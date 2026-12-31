export const TIPOS_PROFESIONAL = {
    psicopedagogia: { tabla: 'psicopedagogia', pk: 'id_psicopedagogia' },
    fonoaudiologia: { tabla: 'fonoaudiologia', pk: 'id_fonoaudiologia' },
    psicologia: { tabla: 'psicologia', pk: 'id_psicologia' },
    terapia_ocupacional: { tabla: 'terapia_ocupacional', pk: 'id_terapia_ocupacional' },
}

export const definicionDe = (tipo) => {
    const definicion = TIPOS_PROFESIONAL[tipo]
    if (!definicion) {
        throw new Error(`Tipo de profesional desconocido: ${tipo}`)
    }
    return definicion
}

export class Profesional {
    id
    nombre
    telefono

    constructor (id, nombre, telefono) {
        this.id = id
        this.nombre = nombre
        this.telefono = telefono
    }
}