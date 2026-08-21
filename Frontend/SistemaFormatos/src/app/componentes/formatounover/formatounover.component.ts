import { Component, OnInit } from '@angular/core';
import { UsersService } from '../../servicios/users.service';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';

import * as pdfMake from 'pdfmake/build/pdfmake';
import * as pdfFonts from 'pdfmake/build/vfs_fonts';

(pdfMake as any).vfs = (pdfFonts as any).vfs;

@Component({
  selector: 'app-formatounover',
  templateUrl: './formatounover.component.html',
  styleUrls: ['./formatounover.component.css']
})
export class FormatounoverComponent implements OnInit {

  listaformatos1: any[] = [];
  tiposNecesidad: any[] = [];
  usuario: any = [];
  usersAux: any = [];

  index: number = 1;
  pages: number = 1;

  public browserRefresh: boolean = false;

  constructor(
    private userService: UsersService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.cargarListaFormatos1();
    this.cargarTiposNecesidad();
  }

  // ==========================================
  // VER REPORTE
  // ==========================================
  verReporteFormato1(idformato1: any): void {

    console.log('ID FORMATO 01:', idformato1);

    alert(idformato1);
  }

  private normalizarTexto(valor: any): string {
    if (valor === null || valor === undefined || valor === '') {
      return '';
    }

    if (Array.isArray(valor)) {
      return valor
        .map((item: any) => this.normalizarTexto(item))
        .filter((item: string) => item !== '')
        .join(', ');
    }

    if (typeof valor === 'object') {
      const candidatos = [
        valor.nombre,
        valor.descripcion,
        valor.texto,
        valor.valor,
        valor.email,
        valor.correo,
        valor.nombre_archivo,
        valor.archivo,
        valor.titulo
      ];

      const texto = candidatos.find((item: any) => item !== null && item !== undefined && item !== '');
      return texto !== undefined ? String(texto) : '';
    }

    return String(valor);
  }

  private findInObject(formato: any, aliases: string[]): any {
    if (!formato || typeof formato !== 'object') {
      return undefined;
    }

    const keys = Object.keys(formato);

    for (const alias of aliases) {
      const exact = formato[alias];
      if (exact !== undefined && exact !== null && exact !== '') {
        return exact;
      }

      const match = keys.find((key) => key.toLowerCase() === alias.toLowerCase());
      if (match && formato[match] !== undefined && formato[match] !== null && formato[match] !== '') {
        return formato[match];
      }

      const partial = keys.find((key) => key.toLowerCase().includes(alias.toLowerCase()));
      if (partial && formato[partial] !== undefined && formato[partial] !== null && formato[partial] !== '') {
        return formato[partial];
      }
    }

    return undefined;
  }

  private getValue(formato: any, keys: string[], fallback: any = ''): any {
    for (const key of keys) {
      const value = this.findInObject(formato, [key]);
      if (value !== undefined && value !== null && value !== '') {
        return value;
      }
    }
    return fallback;
  }

  private getTextValue(formato: any, keys: string[]): string {
    const value = this.getValue(formato, keys, '');
    return this.normalizarTexto(value);
  }

  private getConsecuencias(formato: any): string[] {
    const desdeString = this.normalizarTexto(this.getValue(formato, ['consecuencias', 'consecuencia', 'consecuencia_descripcion']));
    const desdeArray = Array.isArray(formato?.consecuencias)
      ? formato.consecuencias
      : [];

    const normalizadas = desdeArray.map((item: any) => this.normalizarTexto(item?.descripcion ?? item?.nombre ?? item));

    const stringParts = desdeString
      ? desdeString.split(',').map((item: string) => item.trim()).filter((item: string) => item !== '')
      : [];

    const valores = [
      this.getValue(formato, ['formato1_consecuencia1', 'consecuencia1', 'consecuencia_1', 'consecuencia1_descripcion']),
      this.getValue(formato, ['formato1_consecuencia2', 'consecuencia2', 'consecuencia_2', 'consecuencia2_descripcion']),
      this.getValue(formato, ['formato1_consecuencia3', 'consecuencia3', 'consecuencia_3', 'consecuencia3_descripcion'])
    ].map((valor) => this.normalizarTexto(valor));

    const resultado = [...normalizadas, ...stringParts];
    valores.forEach((valor) => {
      if (valor && resultado.length < 3) {
        resultado.push(valor);
      }
    });

    while (resultado.length < 3) {
      resultado.push('');
    }

    return resultado.slice(0, 3);
  }

  private getDocumentos(formato: any): { actaDescripcion: string; acuerdo: string; acuerdoRuta: string; criterio: string; criterioRuta: string } {
    const actaDescripcion = this.getTextValue(formato, ['anexo_acta_trabajo_descripcion', 'formato1_acta_trabajo', 'acta_trabajo_descripcion', 'actaTrabajoTexto']);
    const acuerdo = this.getValue(formato, ['anexo_acuerdo_calidad', 'formato1_acuerdo_calidad', 'acuerdo_calidad', 'acuerdoCalidad', 'acuerdo_de_calidad', 'acuerdo'], false);
    const criterio = this.getValue(formato, ['anexo_criterio_aceptacion', 'formato1_criterio_calidad', 'criterio_evaluacion', 'criterioCalificacion', 'criterio_de_calificacion', 'criterio'], false);

    return {
      actaDescripcion: actaDescripcion.toLowerCase() === 'no' ? '' : actaDescripcion,
      acuerdo: this.normalizarTexto(acuerdo),
      acuerdoRuta: this.getTextValue(formato, ['anexo_acuerdo_calidad_ruta']),
      criterio: this.normalizarTexto(criterio),
      criterioRuta: this.getTextValue(formato, ['anexo_criterio_aceptacion_ruta'])
    };
  }

  private textoTiposNecesidad(formato: any): string {
    const codigoSeleccionado = String(this.getValue(formato, [
      'formato1_tipo_capacitacion',
      'tipo_capac_codigo',
      'tipo_necesidad'
    ], ''));
    
    const nombreSeleccionado = this.getTextValue(formato, [
      'tipo_capac_nombre',
      'tipo_necesidad_nombre'
    ]);

    const tipos = this.tiposNecesidad.length
      ? this.tiposNecesidad
      : (nombreSeleccionado ? [{ tipo_capac_codigo: codigoSeleccionado, tipo_capac_nombre: nombreSeleccionado }] : []);

    const opciones = tipos
      .map((tipo: any) => {
        const codigo = String(tipo.tipo_capac_codigo ?? '');
        const nombre = this.normalizarTexto(tipo.tipo_capac_nombre);
        const seleccionado = codigo === codigoSeleccionado || nombre === nombreSeleccionado;
        return `${seleccionado ? '[X]' : '[ ]'} ${nombre}`;
      });

    return opciones.length ? opciones.join('\n') : 'No registrado';
  }

  private nombreArchivo(ruta: string): string {
    if (!ruta || ruta.toLowerCase() === 'no') {
      return 'No adjuntado';
    }
    return ruta.split('/').pop() || ruta;
  }

  private estadoDocumento(valor: string): string {
    const existe = !!valor && valor.trim() !== '' && valor.toLowerCase() !== 'no';
    return existe ? '[X] Sí    [ ] No' : '[ ] Sí    [X] No';
  }

  private urlArchivo(ruta: string): string | undefined {
    if (!ruta || ruta.toLowerCase() === 'no') {
      return undefined;
    }
    return ruta.startsWith('http') ? ruta : `http://localhost${ruta}`;
  }


  // ==========================================
  // GENERAR / VER PDF
  // ==========================================
  verFormularioPDF(idformato1: any): void {

  console.log('ID RECIBIDO:', idformato1);

  const formato = this.listaformatos1.find(
    (f: any) => String(f.id) === String(idformato1)
  );

  console.log('FORMATO ENCONTRADO:', formato);

console.log('================================');
console.log('PRUEBA TEMÁTICAS PDF');
console.log('FORMATO COMPLETO:', formato);
console.log('CAMPOS DISPONIBLES:', Object.keys(formato));
console.log('formato1_tematicas:', formato.formato1_tematicas);
console.log('tematicas_tentativas:', formato.tematicas_tentativas);
console.log('================================');

  if (!formato) {

    Swal.fire(
      'Error',
      'No se encontró el registro del Formato 01',
      'error'
    );

    return;
  }

  const correo = this.getTextValue(formato, ['formato1_correo', 'correo', 'email', 'correo_electronico', 'e_mail']);
  const fechaElaboracion = this.getTextValue(formato, [
    'formato1_fecha_elaboracion',
    'fecha_elaboracion',
    'fecha_de_elaboracion',
    'fecha_creacion',
    'formato1_fecha_ejecucion',
    'fecha_ejecucion'
  ]);

  const tematicas = this.getTextValue(formato, [
    'tematicas_tentativas',
    'tematicas_tentativas_txt',
    'formato1_tematicas',
    'tematicas',
    'tema_tentativo'
  ]);

  const mesEjecucion = this.getTextValue(formato, [
    'formato1_mes_ejecucion',
    'mes_ejecucion',
    'mesdeejecucion',
    'mes_ejecucion_nombre',
    'mesejecucion'
  ]);

  const numeroPersonas = this.getTextValue(formato, [
    'formato1_numero_personas',
    'numero_personas',
    'numeropersonas',
    'cantidad_personas'
  ]);

  const cargaHoraria = this.getTextValue(formato, [
    'formato1_carga_horaria',
    'carga_horaria',
    'cargahoraria',
    'horas'
  ]);

  const instructores = this.getTextValue(formato, [
    'instructores_tentativos',
    'formato1_instructores_tentativos',
    'instructores',
    'instructor_tentativo',
    'instructor'
  ]);

  const fechaEjecucion = this.getTextValue(formato, [
    'formato1_fecha_ejecucion',
    'fecha_ejecucion',
    'fecha_de_ejecucion',
    'fecha_ejecucion_reporte'
  ]);

  const consecuencias = this.getConsecuencias(formato);
  const documentos = this.getDocumentos(formato);
  const tiposNecesidad = this.textoTiposNecesidad(formato);

  const documentDefinition: any = {

  pageSize: 'A4',

  pageMargins: [40, 45, 40, 45],

  content: [

    // =====================================================
    // ENCABEZADO
    // =====================================================

    {
      text: 'FORMATO 01',
      fontSize: 16,
      bold: true,
      alignment: 'center',
      margin: [0, 0, 0, 5]
    },



    // =====================================================
    // 1. INFORMACIÓN DE LA INSTITUCIÓN / EMPRESA
    // =====================================================

    

    {
  table: {

    widths: ['35%', '32.5%', '32.5%'],

    body: [

      // TIPO DE NECESIDAD Y OPCIONES
      [
        {
          text: 'TIPO DE NECESIDAD',
          style: 'tituloSeccion',
          alignment: 'left',
          margin: [0, 5, 0, 5]
        },
        {
          colSpan: 2,
          table: {
            widths: ['*', 28.35],
            body: [[
              {
                text: tiposNecesidad,
                margin: [8, 5, 0, 5]
              },
              {
                svg: `
    <svg width="30" height="30" viewBox="0 0 30 55">
      <g transform="rotate(-90 15 40)">
        <text
          x="15"
          y="45"
          text-anchor="middle"
          font-family="Arial"
          font-size="14"
          font-weight="bold">
          NSIB
        </text>
      </g>
    </svg>
  `,
                fillColor: '#FFFF00',
                alignment: 'center',
                bold: true,
                margin: [0, 0, 0, 5],
                angle:90
              }
            ]]
          },
          layout: 'noBorders'
        },
        {}
      ],

      // TÍTULO: INFORMACIÓN DE LA INSTITUCIÓN / EMPRESA
      [
        {
          text: 'INFORMACIÓN DE LA INSTITUCIÓN / EMPRESA',
          style: 'tituloSeccion',
          colSpan: 3,
          alignment: 'left',
          margin: [0, 5, 0, 5]
        },
        {},
        {}
      ],

      // FECHA DE ELABORACIÓN
      [
        {
          text: 'Fecha de elaboración',
          style: 'campo'
        },
        {
          text: fechaElaboracion || '',
          colSpan: 2
        },
        {}
      ],

      // INSTITUCIÓN / EMPRESA
      [
        {
          text: 'Institución / Empresa',
          style: 'campo'
        },
        {
          text: formato.formato1_institucion || '',
          colSpan: 2
        },
        {}
      ],

      // PERSONA DE CONTACTO
      [
        {
          text: 'Persona de contacto',
          style: 'campo'
        },
        {
          text: formato.formato1_persona_contacto || '',
          colSpan: 2
        },
        {}
      ],

      // TELÉFONO Y E-MAIL 
      [
        {
          text: 'Teléfono',
          style: 'campo'
        },
        formato.formato1_telefono || '',
        {
          text: 'E-mail: ' + (correo || ''),
          style: 'campo'
        }
      ]

    ]

  },

  layout: {

    hLineWidth: function () {
      return 0.8;
    },

    vLineWidth: function () {
      return 0.8;
    },

    paddingLeft: function () {
      return 6;
    },

    paddingRight: function () {
      return 6;
    },

    paddingTop: function () {
      return 6;
    },

    paddingBottom: function () {
      return 6;
    }

  },

  margin: [0, 5, 0, 15]
},

    // =====================================================
    // 2. DETALLE DE CAPACITACIÓN
    // =====================================================

    {
  table: {

    widths: ['35%', '32.5%', '32.5%'],

    body: [

      // TÍTULO
      [
        {
          text: 'DETALLE DE CAPACITACIÓN',
          style: 'tituloSeccion',
          colSpan: 3,
          alignment: 'left',
          margin: [0, 5, 0, 5]
        },
        {},
        {}
      ],

      // TEMÁTICAS TENTATIVAS
      [
  {
    text: 'Temáticas tentativas',
    style: 'campo'
  },
  {
    text: (tematicas || '')
      .split(',')
      .map((t: string) => t.trim())
      .join('\n'),
    colSpan: 2
  },
  {}
],
      // MES DE EJECUCIÓN Y MODALIDAD
      [
        {
          text: 'Mes de ejecución',
          style: 'campo'
        },
        mesEjecucion || '',
        {
          text: 'Modalidad: ' + (formato.modalidad_nombre || formato.modalidad || ''),
          style: 'campo'
        }
      ],

      // NÚMERO DE PERSONAS Y CARGA HORARIA
      [
        {
          text: 'Número de personas',
          style: 'campo'
        },
        numeroPersonas || '',
        {
          text: 'Carga horaria: ' +
            (cargaHoraria || ''),
          style: 'campo'
        }
      ]

    ]

  },

  layout: {

    hLineWidth: function () {
      return 0.8;
    },

    vLineWidth: function () {
      return 0.8;
    },

    paddingLeft: function () {
      return 6;
    },

    paddingRight: function () {
      return 6;
    },

    paddingTop: function () {
      return 6;
    },

    paddingBottom: function () {
      return 6;
    }

  },

  margin: [0, 5, 0, 15]
},

    // =====================================================
    // 3. PROPUESTA
    // =====================================================

{
  table: {

    widths: ['35%', '32.5%', '32.5%'],

    body: [

      // TÍTULO
      [
        {
          text: 'PROPUESTA',
          style: 'tituloSeccion',
          colSpan: 3,
          alignment: 'left',
          margin: [0, 5, 0, 5]
        },
        {},
        {}
      ],

      // INSTRUCTORES
      [
  {
    text: 'Instructores tentativos',
    style: 'campo'
  },
  {
    text: (instructores || '')
      .split(',')
      .map((i: string) => i.trim())
      .join('\n'),
    colSpan: 2
  },
  {}
],

      // FECHA E INVERSIÓN
      [
        {
          text: 'Fecha de ejecución',
          style: 'campo'
        },
        fechaEjecucion || '',
        {
          text: 'Inversión: ' +
            (formato.formato1_inversion
              ? '$ ' + formato.formato1_inversion
              : ''),
          style: 'campo'
        }
      ]

    ]

  },

  layout: {

    hLineWidth: function () {
      return 0.8;
    },

    vLineWidth: function () {
      return 0.8;
    },

    paddingLeft: function () {
      return 6;
    },

    paddingRight: function () {
      return 6;
    },

    paddingTop: function () {
      return 6;
    },

    paddingBottom: function () {
      return 6;
    }

  },

  margin: [0, 5, 0, 15]
},
    // =====================================================
    // 4. Consecuencias
    // =====================================================
 {
  table: {

    widths: ['35%', '65%'],

    body: [

      // TÍTULO 
      [
        {
          text: 'CONSECUENCIAS POTENCIALES DE NO EJECUTAR EL EVENTO DE CAPACITACIÓN',
          style: 'tituloSeccion',
          colSpan: 2,
          alignment: 'left',
          margin: [0, 5, 0, 5]
        },
        {}
      ],

      // CONSECUENCIA 1
     [
  {
    text: consecuencias[0] || '',
    colSpan: 2,
    style: 'campo'
  },
  {}
],

[
  {
    text: consecuencias[1] || '',
    colSpan: 2,
    style: 'campo'
  },
  {}
],

[
  {
    text: consecuencias[2] || '',
    colSpan: 2,
    style: 'campo'
  },
  {}
]

    ]

  },

  layout: {

    hLineWidth: function () {
      return 0.8;
    },

    vLineWidth: function () {
      return 0.8;
    },

    paddingLeft: function () {
      return 6;
    },

    paddingRight: function () {
      return 6;
    },

    paddingTop: function () {
      return 6;
    },

    paddingBottom: function () {
      return 6;
    }

  },

  margin: [0, 5, 0, 15]
},


  // =====================================================
  // DOCUMENTOS ANEXADOS
  // =====================================================

 {
  table: {

    widths: ['33.33%', '33.33%', '33.34%'],

    body: [

      // TÍTULO 
      [
        {
          text: 'DOCUMENTOS ANEXOS',
          style: 'tituloSeccion',
          colSpan: 3,
          alignment: 'left',
          margin: [0, 5, 0, 5]
        },
        {},
        {}
      ],

      // DOCUMENTOS ANEXOS EN UNA SOLA FILA
      [
        {
          text: documentos.actaDescripcion
            ? 'Acta de trabajo: ' + documentos.actaDescripcion
            : 'Acta de trabajo: [ ] Sí    [X] No',
          style: 'campo',
          alignment: 'center'
        },
        {
          text: 'Acuerdo de calidad: ' + this.estadoDocumento(documentos.acuerdo),
          style: 'campo',
          alignment: 'center',
          link: this.urlArchivo(documentos.acuerdoRuta)
        },
        {
          text: 'Criterio de calificación: ' + this.estadoDocumento(documentos.criterio),
          style: 'campo',
          alignment: 'center',
          link: this.urlArchivo(documentos.criterioRuta)
        }
      ]

    ]

  },

  layout: {

    hLineWidth: function () {
      return 0.8;
    },

    vLineWidth: function () {
      return 0.8;
    },

    paddingLeft: function () {
      return 6;
    },

    paddingRight: function () {
      return 6;
    },

    paddingTop: function () {
      return 6;
    },

    paddingBottom: function () {
      return 6;
    }

  },

  margin: [0, 5, 0, 15]
}
  ],

    
 

  // =====================================================
  // ESTILOS
  // =====================================================

  styles: {

    tituloSeccion: {
      fontSize: 11,
      bold: true
    },

    campo: {
      bold: true
    }

  },


  defaultStyle: {

    fontSize: 9

  },


  // =====================================================
  // PIE DE PÁGINA
  // =====================================================

  footer: function (
    currentPage: number,
    pageCount: number
  ) {

    return {

      text:
        'Página ' +
        currentPage +
        ' de ' +
        pageCount,

      alignment: 'center',

      fontSize: 8,

      margin: [0, 10, 0, 0]

    };

  }

};


  console.log('GENERANDO PDF...');

  (pdfMake as any)
    .createPdf(documentDefinition)
    .open();

}
  // ==========================================
  // CARGAR FORMATOS
  // ==========================================
  cargarListaFormatos1(): void {

    const data = {
      fx: 'verformato1',
      d: {},
      dpro: 0,
      dus: 0,
      dcx: 1
    };

    console.log('================================');
    console.log('CONSULTANDO FORMATOS 01');
    console.log('DATOS ENVIADOS:', data);
    console.log('================================');

    this.userService.getListaFormatos1(data).subscribe({

      next: (res: any) => {

        console.log('RESPUESTA COMPLETA:', res);

        // ==========================================
        // VALIDAR RESPUESTA
        // ==========================================

        if (!res) {

          console.error('El servidor no devolvió respuesta');

          this.listaformatos1 = [];

          return;
        }

        console.log('DATA:', res.data);

        // ==========================================
        // VALIDAR DATA
        // ==========================================

        if (!res.data) {

          console.error(
            'La respuesta no contiene la propiedad data'
          );

          this.listaformatos1 = [];

          return;
        }

        console.log(
          'SUCCESS:',
          res.data.success
        );

        console.log(
          'ESTADO:',
          res.data.estado
        );

        console.log(
          'ITEM:',
          res.data.item
        );


        // ==========================================
        // CARGAR REGISTROS
        // ==========================================

        if (
          res.data.success === true &&
          res.data.estado > 0
        ) {

         

          if (
            Array.isArray(res.data.item)
          ) {

             

            this.listaformatos1 = res.data.item;
                console.log('================================');
    console.log('PRUEBA RESPUESTA DEL SERVIDOR');
    console.log('PRIMER REGISTRO:', this.listaformatos1[0]);
    console.log(
      'CAMPOS:',
      Object.keys(this.listaformatos1[0])
    );
    console.log(
      'TEMÁTICAS RECIBIDAS:',
      this.listaformatos1[0].tematicas_tentativas
    );
    console.log('================================');
            console.log('REGISTRO COMPLETO:', this.listaformatos1[0]);
            console.log(
  'CAMPOS DEL FORMATO 01:',
  Object.keys(this.listaformatos1[0])
);

console.log(
  'DATOS COMPLETOS DEL FORMATO 01:',
  this.listaformatos1[0]
);

            console.log(
              'FORMATOS ENCONTRADOS:',
              this.listaformatos1.length
            );

            console.table(
              this.listaformatos1
            );

          } else {

            console.warn(
              'El servidor respondió correctamente, pero item no es un arreglo'
            );

            this.listaformatos1 = [];
          }

        } else {

          console.warn(
            'El servidor no encontró registros de Formato 01'
          );

          this.listaformatos1 = [];
        }

      },

      // ==========================================
      // ERROR
      // ==========================================

      error: (err: HttpErrorResponse) => {

        console.error(
          'ERROR AL CONSULTAR FORMATOS 01:',
          err
        );
        
        this.listaformatos1 = [];

        Swal.fire(
          'Error',
          'No se pudieron cargar los registros de Formato 01',
          'error'
        );
      }

    });
  }

  private cargarTiposNecesidad(): void {
    const data = {
      fx: 'tipocapacitacion',
      d: {},
      dpro: 0,
      dus: 0,
      dcx: 1
    };

    this.userService.getListaFormatos1(data).subscribe({
      next: (res: any) => {
        if (res?.data?.success && res.data.estado > 0 && Array.isArray(res.data.item)) {
          this.tiposNecesidad = res.data.item;
        }
      },
      error: (err: HttpErrorResponse) => {
        console.error('No se pudo cargar el catálogo de tipos de necesidad:', err);
      }
    });
  }

}
