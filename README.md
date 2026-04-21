ACTIVIDAD 1

1. In car.entity.ts: why does nombre have unique: true but modelo does not?
    rta. 
    porque nombre es el identificado de negocio del carro, pot lo cual, NO pueden existir
    dos carros con el mismo nombre. Por otro lado, el modelo es solo una descripción ya que 
    pueden existir varios carros dentro de la base de datos con el mismo modelo.

2. In cars.service.ts: which methods have try/catch and why not all of them?
    rta.
    Los métodos que tienen try/catch son create y update porque estos métodos puede llegar a
    violar la restricción de nombre unico y la excepción se debe manejar. Por otro lado, los demás
    método no tienen ningún efecto sobre la variable unica (nombre del carro).

3. In cars.service.ts: what would happen if Logger was called without the 'Cars' argument?
    rta. Seguiría funcionando pero en los logs del servidor el contexto aparecería como [Object] o
    vacío en lugar de [Cars]. El argumento es solo una etiqueta para identificar de qué módulo viene 
    el log.

4. In cars.module.ts: what happens if you forget to import CarsModule in AppModule?
    rta. La app arranca sin errores pero los endpoints /api/cars simplemente no existe y NestJS
    devolvería 404 en todas las rutas del módulo.

5. In cars.controller.ts: why does only the DELETE endpoint use ParseMongoIdPipe?
    rta. Es una decisión de diseño del taller para mostrar cómo funciona un Pipe. Los otros endpoints 
    (GET :id, PATCH :id) ya validan el ID dentro del servicio con isValidObjectId() antes de ir a la base de datos. 
    El DELETE en cambio llama directamente a deleteOne sin pasar por findOne, así que necesita el Pipe
    en el controlador para no llegar al servicio con un ID inválido. En producción lo ideal sería usar el 
    Pipe en todos los endpoints con :id.

PREGUNTAS ARCHIVO TASKS.md

Q1: La linea createCarDto.nombre = createCarDto.nombre.toLowerCase(); toma el nombre del carro pasado por el usuario
    y lo convierte en minusculas. Por lo tanto, en este caso especifico los nombres terminan siendo el mismo y
    y MongoDB los detectará como duplicados. Sin esa linea, la restricción unique no protegería contra
    diferencias de capitalización.

Q2: Son dos capas de validación con objetivos distintos:
    1. Si findOne no tuviera isValidObjectId y recibiera "abc", Mongoose intentaría hacer findById("abc") con un ID
        malformado y lanzaría un error no controlado. El cliente recibirá un mensaje de 500 porque nadie lo atrapa con
        un mensaje útil.
    2. Si remove no tuviera ParseMogoIdPipe y recibiera "abc", llegaría al servicio deleteOne({_id:"abc"}) fallaría
        internamente y también se recibiría un mensaje 500 i un error inesperado de Mongoose.
    dónde se corta el flujo: el Pipe lo hace antes de entrar al controlador, isValidObjectId lo hace dentro del servicio.

Q3: findAll solo lee datos. Nunca puede violar una restriccion de unicidad. create escribe un documento nuevo y puede 
    chocar contra el indice unique de nombre. Sin el try/catch, ese error es un error crudo de Mongoose. NestJS no sabe cómo manejarlo y lo convierte en 500. Con el try/catch y handleException se reintercepta y devuelve 400 con un mensaje legible.

Q4: El método hace 2 queries:
    * uno en findOne (el findById) 
    * uno en car.updateOne(updateCarDto). 
    
    Sí puede haber diferencia entre lo que retorna la API y lo que está en MongoDB. El spread { ...car.toJSON(), ...updateCarDto } construye el objeto en memoria mezclando el documento original con los campos del DTO.
    Si el DTO tiene nombre: "mater" y el servicio lo convierte a lowercase antes del try, el spread devuelve el nombre en minúsculas. Pero si hubiera algún hook de Mongoose que transformara el valor al guardarlo (por ejemplo un pre('save')), lo que retorna la API sería diferente a lo que quedó guardado.

Q5: Con forRoot(process.env.MONGODB_URL), JavaScript evalúa process.env.MONGODB_URL en el momento en que el archivo 
    del módulo se parsea, antes de que ConfigModule haya cargado el .env. El resultado es undefined, y Mongoose intenta conectarse a undefined o al fallback hardcodeado.forRootAsync con useFactory retrasa la evaluación hasta que NestJS inicializa los módulos en orden — ConfigModule carga primero el .env, y solo entonces ejecuta la factory con las variables ya disponibles.

Q6: * Primer estudiante: la app arranca sin errores. NestJS simplemente no registra las rutas de ese módulo. 
    El error aparece en el primer request a /api/cars. No hay error en startup.
    * Segundo estudiante: la app falla al arrancar con un error. El archivo a revisar es cars.module.ts. Falta el MongooseModule.forFeature([{ name: Car.name, schema: CarSchema }]) en el array imports.

Q7: La ventaja es eficiencia: hace 1 sola query en lugar de 2 (findById + deleteOne). Si el carro no existe, 
    deletedCount === 0 lo detecta igualmente.
    Con ParseMongoIdPipe el ID siempre llega con formato válido de ObjectId, pero deletedCount puede ser 0 cuando el carro existía antes pero fue eliminado entre el momento en que el cliente obtuvo el ID y el momento en que ejecutó el DELETE — condición de carrera (race condition). También si el ID tiene formato válido pero simplemente nunca existió en la base de datos.

Q8: La ventaja arquitectural perdida es la separación de responsabilidades: el Pipe valida el formato del
    ID en la capa de transporte (controlador), antes de que el negocio (servicio) se involucre. Si la validación está en el servicio, el servicio mezcla lógica de negocio con validación de entrada HTTP.
    El Pipe ejecuta antes del controlador. Si la misma validación está en el servicio, ejecuta mucho más tarde en el ciclo.
    Sin @Injectable(), NestJS no puede instanciar el Pipe mediante su sistema de inyección de dependencias. Sin embargo, si el Pipe no tiene dependencias inyectadas, NestJS puede instanciarlo directamente como una clase plana.

Q9: * Primer escenario: mover useGlobalPipes antes de setGlobalPrefix y enableCors no cambia el comportamiento. 
    Estos tres métodos solo registran configuración en el objeto app — no tienen orden de dependencia entre sí. Todo se aplica antes de que app.listen() empiece a aceptar requests.
    * Segundo escenario: mover enableCors() después de app.listen() sí puede causar problemas. listen() empieza a aceptar conexiones inmediatamente. Si llega un request antes de que enableCors() se registre, ese request no tendrá los headers CORS y el navegador lo rechazará. enableCors debe estar registrado antes de app.listen() para garantizar que aplica a todas las conexiones desde el primer momento.