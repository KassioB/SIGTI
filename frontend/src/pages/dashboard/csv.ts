// Marca de ordem de bytes: faz o Excel ler o arquivo como UTF-8 (acentos corretos)
const UTF8_BOM = String.fromCharCode(0xfeff);

/** Baixa um CSV que o Excel em português abre direto (separador ";" e BOM UTF-8). */
export function downloadCsv(filename: string, header: string[], rows: (string | number)[][]) {
  const escape = (value: string | number) => {
    const text = typeof value === 'number' ? String(value).replace('.', ',') : value;
    return /[";\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const content = [header, ...rows].map((row) => row.map(escape).join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob([UTF8_BOM + content], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
