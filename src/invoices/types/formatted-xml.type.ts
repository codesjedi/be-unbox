export interface KudeData {
  cdc: string;
  fechaEmision: string;
  emisor: Emisor;
  timbrado: Timbrado;
  receptor: Receptor;
  datosPago: DatosPago;
  totales: Totales;
  base64Qr: string;
  items: Item[];
}

export interface Item {
  dCodInt: string;
  dDesProSer: string;
  cUniMed: string;
  dDesUniMed: string;
  dCantProSer: string;
  gValorItem: GValorItem;
  gCamIVA: GCamIVA;
}

export interface GCamIVA {
  iAfecIVA: string;
  dDesAfecIVA: string;
  dPropIVA: string;
  dTasaIVA: string;
  dBasGravIVA: string;
  dLiqIVAItem: string;
  dBasExe: string;
  dSub10: string;
}

export interface GValorItem {
  dPUniProSer: string;
  dTotBruOpeItem: string;
  gValorRestaItem: GValorRestaItem;
}

export interface GValorRestaItem {
  dDescItem: string;
  dDescGloItem: string;
  dAntPreUniIt: string;
  dAntGloPreUniIt: string;
  dTotOpeItem: string;
}

export interface Totales {
  dSubExe: string;
  dSubExo: string;
  dSub5: string;
  dSub10: string;
  dTotOpe: string;
  dTotDesc: string;
  dTotDescGlotem: string;
  dTotAntItem: string;
  dTotAnt: string;
  dPorcDescTotal: string;
  dDescTotal: string;
  dAnticipo: string;
  dRedon: string;
  dTotGralOpe: string;
  dIVA5: string;
  dIVA10: string;
  dLiqTotIVA5: string;
  dLiqTotIVA10: string;
  dTotIVA: string;
  dBaseGrav5: string;
  dBaseGrav10: string;
  dTBasGraIVA: string;
}

export interface DatosPago {
  iCondOpe: string;
  dDCondOpe: string;
  gPaConEIni: GPaConEIni;
}

export interface GPaConEIni {
  iTiPago: string;
  dDesTiPag: string;
  dMonTiPag: string;
  cMoneTiPag: string;
  dDMoneTiPag: string;
}

export interface Receptor {
  iNatRec: string;
  iTiOpe: string;
  cPaisRec: string;
  dDesPaisRe: string;
  iTiContRec: string;
  dRucRec: string;
  dDVRec: string;
  dNomRec: string;
  dEmailRec: string;
}

export interface Timbrado {
  iTiDE: string;
  dDesTiDE: string;
  dNumTim: string;
  dEst: string;
  dPunExp: string;
  dNumDoc: string;
  dFeIniT: string;
}

export interface Emisor {
  dRucEm: string;
  dDVEmi: string;
  iTipCont: string;
  cTipReg: string;
  dNomEmi: string;
  dNomFanEmi: string;
  dDirEmi: string;
  dNumCas: string;
  dCompDir1: string;
  cDepEmi: string;
  dDesDepEmi: string;
  cDisEmi: string;
  dDesDisEmi: string;
  cCiuEmi: string;
  dDesCiuEmi: string;
  dTelEmi: string;
  dEmailE: string;
  dDenSuc: string;
  gActEco: GActEco[];
}

export interface GActEco {
  cActEco: string;
  dDesActEco: string;
}
