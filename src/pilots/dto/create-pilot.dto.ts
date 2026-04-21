import { IsBoolean, IsNotEmpty, IsNumber, IsPositive, IsString, Min, MinLength } from 'class-validator';

export class CreatePilotDto{

    @IsString()
    @IsNotEmpty()
    nombre: string;

    @IsString()
    @IsNotEmpty()
    escuderia: string;

    @IsNumber()
    @IsPositive()
    numero: number;

    @IsBoolean()
    activo: boolean;

    @IsNumber()
    @Min(0)
    campeonatos: number;
}