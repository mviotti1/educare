export class Colegio {
    id_colegio
    nombre
    ubicacion
    telefono
    correo
    activo

    constructor (id_colegio, nombre, ubicacion, telefono, correo, activo) {
        this.id_colegio = id_colegio
        this.nombre = nombre
        this.ubicacion = ubicacion
        this.telefono = telefono
        this.correo = correo
        this.activo = activo
    }
}