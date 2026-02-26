export type HelgaImageField = string | string[] | null | undefined;

export interface HelgaHistorialItem {
  id: number;
  hawb?: string | null;
  tracking_tienda_casillero?: string | null;
  contenido?: string | null;
  imagen?: HelgaImageField;
  [key: string]: any;
}

export interface HelgaHistorialResponse {
  datos?: {
    data?: HelgaHistorialItem[];
    [key: string]: any;
  } | null;
  msg?: any;
  errores?: any;
}
