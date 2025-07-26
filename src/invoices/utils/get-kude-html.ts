export function getKudeHtml(bodyContent: string) {
  return `
<html lang='es'>
  <head>
    <meta charset='UTF-8' />
    <title>Factura electrónica</title>

    <style>
      body {
        font-family: Arial, sans-serif;
        padding: 0;
        font-size: 13px;
      }

      .flex-1 {
        flex: 1;
      }

      .factura {
        width: 90vw;
        height: 95vh;
        border: 1px solid #000;
        padding: 16px 16px 0 16px;
        margin: 0 auto;
        background: #fff;

        display: flex;
        flex-direction: column;
      }

      header {
        display: flex;
        border-bottom: 2px solid #000;
        padding-bottom: 8px;
        margin-bottom: 10px;
        align-items: flex-start;
      }

      .header-left .logo {
        width: 120px;
        margin-right: 16px;
      }

      .header-center {
        flex: 2;
        text-align: left;
        padding: 0 16px;
      }

      .kude-title {
        font-weight: bold;
        font-size: 1.1em;
        margin-bottom: 4px;
      }

      .empresa-detalle {
        font-size: 0.95em;
        margin-top: 6px;
        line-height: 1.2;
      }

      .header-right {
        flex: 1.2;
        font-size: 0.98em;
        text-align: left;
        border-left: 2px solid #000;
        padding-left: 12px;
      }

      .bold {
        font-weight: bold;
      }

      .datos-factura {
        margin: 20px 10px;
        font-size: 0.98em;
      }

      .datos-row {
        display: flex;
        justify-content: space-between;
        margin: 5px 0px;

        div {
          flex: 1;
          min-width: 200px;
        }
      }

      /* Details table */

      .detalle {
        /* background-color: gray; */
        padding: 2px;
        flex: 1;
      }

      .detalle-table {
        width: 100%;
        border: 1px solid black;
        border-collapse: collapse;
        margin-top: 10px;
        font-size: 0.98em;
        height: 100%;

        tr {
          vertical-align: baseline;
        }
      }

      .detalle-table th {
        background: #f2f2f2;
        font-weight: bold;
      }

      .detalle-table th {
        padding: 8px 6px !important;
        border: 1px solid #000;
      }

      .detalle-table td {
        border-right: 1px solid #000;
        padding: 4px 6px;
      }

      /* Totals */

      .totales {
        margin: 20px 0px;
        border: 1px solid black;
        background-color: #f2f2f2;
        padding: 20px 10px;
      }

      .totales-row {
        display: flex;
        margin: 5px 0px;
        justify-content: space-between;
        margin-bottom: 2px;
      }

      /* Footer */

      footer {
        border: 2px solid #000;
        padding: 20px;
        font-size: 0.97em;
        margin-bottom: 20px;
        display: flex;
      }

      .footer-qr img {
        width: 120px;
        border: 1px solid #000;
        margin-right: 16px;
      }

      .footer-info {
        flex: 1;
        .cdc {
          font-size: 1.6em;
        }
      }

      .footer-link {
        color: #000;
        font-weight: bold;
        text-decoration: underline;
      }

      .footer-nota {
        font-size: 0.95em;
        color: #333;
        margin-top: 6px;
        border-top: 1px dashed #aaa;
        padding-top: 4px;
        text-align: left;
      }
    </style>
  </head>
  <body>
    ${bodyContent}
  </body>
</html>
    `;
}
