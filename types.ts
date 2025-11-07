export interface Story {
    titulo: string;
    contenido: string;
    date: string; // YYYY-MM-DD
    imagenUrl?: string; // base64 data URL
    bibliografia?: string;
}