// Quotes cells and prevents spreadsheet programs from treating user text as formulas,
// including when whitespace or a BOM precedes a formula marker.
export function csvCell(value){
 let text=String(value??'')
 if(/^[\s\uFEFF]*[=+@-]/u.test(text)||/^[\t\r\n]/.test(text))text="'"+text
 return '"'+text.replaceAll('"','""')+'"'
}
