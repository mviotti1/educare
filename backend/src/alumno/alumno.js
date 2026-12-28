export class Alumno {
    id_alumno
    id_colegio
    id_cud
    id_psicopedagogia
    id_fonoaudiologia
    id_psicologia
    id_terapia_ocupacional
    id_tipo_educacion
    curso
    nombre
    apellido
    activo

    constructor (id_alumno, id_colegio, id_cud, id_psicopedagogia, id_fonoaudiologia, id_psicologia, id_terapia_ocupacional, id_tipo_educacion, curso, nombre, apellido, activo) {
        this.id_alumno = id_alumno
        this.id_colegio = id_colegio
        this.id_cud = id_cud
        this.id_psicopedagogia = id_psicopedagogia
        this.id_fonoaudiologia = id_fonoaudiologia
        this.id_psicologia = id_psicologia
        this.id_terapia_ocupacional = id_terapia_ocupacional
        this.id_tipo_educacion = id_tipo_educacion
        this.curso = curso
        this.nombre = nombre
        this.apellido = apellido
        this.activo = activo
    }
}