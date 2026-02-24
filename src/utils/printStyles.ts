export const printStyles = `
  <style>
    @page { 
      size: letter;
      margin: 0.7in 1.5cm 1.5cm 1.5cm;
    }
    @media print {
      body { 
        font-family: Arial, sans-serif;
        font-size: 11pt;
        line-height: 1.3;
        color: #000;
      }
      
      /* Headers */
      h1 {
        font-size: 18pt;
        font-weight: bold;
        text-align: center;
        margin: 0 0 1cm 0;
      }
      h2 {
        font-size: 14pt;
        margin: 0.5cm 0;
      }
      h3 {
        font-size: 12pt;
        margin: 0.3cm 0;
      }

      /* Tables */
      table {
        width: 100%;
        border-collapse: collapse;
        margin-bottom: 0.5cm;
        page-break-inside: auto;
      }
      tr {
        page-break-inside: avoid;
        page-break-after: auto;
      }
      th {
        background-color: #f3f4f6 !important;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
        font-size: 9pt;
        font-weight: bold;
        text-transform: uppercase;
        padding: 0.2cm;
        text-align: left;
        border-bottom: 1px solid #ddd;
      }
      td {
        padding: 0.2cm;
        border-bottom: 1px solid #eee;
        font-size: 10pt;
      }

      /* Top Athletes Specific Styles */
      .top-athletes-entry {
        display: flex !important;
        align-items: center !important;
        padding: 0.5cm 0 !important;
        border-bottom: 1px solid #eee;
      }
      
      .athlete-name {
        font-weight: bold;
        font-size: 12pt;
        margin-right: 1cm;
      }
      
      .athlete-school {
        color: #4a5568;
        margin: 0 1cm;
      }
      
      .athlete-points {
        font-weight: bold;
        color: #2563eb;
        margin-left: auto;
      }

      /* Category Headers */
      .category-header {
        font-size: 14pt;
        font-weight: bold;
        margin: 0.8cm 0 0.4cm 0;
        padding-bottom: 0.2cm;
        border-bottom: 2px solid #2563eb;
      }

      /* Cards and Sections */
      .bg-white, .bg-gray-50, .bg-gray-100 {
        background-color: white !important;
        box-shadow: none !important;
        border: 1px solid #ddd;
        margin-bottom: 0.5cm;
        page-break-inside: avoid;
      }

      /* Headers and Footers */
      .header-section {
        margin-bottom: 0.5cm;
        text-align: center;
      }

      /* Utilities */
      .screen-only {
        display: none !important;
      }
      .page-break-before {
        page-break-before: always;
      }
      .no-break {
        page-break-inside: avoid;
      }

      /* Colors and Medals */
      .text-yellow-500 { color: #b7791f !important; }
      .text-gray-400 { color: #9ca3af !important; }
      .text-orange-500 { color: #c05621 !important; }
      
      /* Status Indicators */
      .status-dns { background-color: #f3f4f6 !important; }
      .status-dnf { background-color: #fbd38d !important; }
      .status-dq { background-color: #feb2b2 !important; }

      /* Bib Numbers */
      .bib-number {
        font-family: monospace;
        padding: 0.1cm 0.2cm;
        background-color: #f3f4f6 !important;
        border-radius: 0.2cm;
      }

      /* Team Points */
      .team-points {
        font-weight: bold;
        font-size: 12pt;
      }

      /* Ensure all icons print */
      svg {
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }

      /* Add spacing between items */
      .space-x-2 > * + * {
        margin-left: 0.5cm !important;
      }
      .space-x-3 > * + * {
        margin-left: 0.75cm !important;
      }
      .space-y-4 > * + * {
        margin-top: 1cm !important;
      }
      .space-y-6 > * + * {
        margin-top: 1.5cm !important;
      }
      .space-y-8 > * + * {
        margin-top: 2cm !important;
      }
    }
  </style>
`;