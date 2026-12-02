// Wraps the assembled page body in a full HTML document and writes index.html.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const body = fs.readFileSync(path.join(root, 'dist-body.html'), 'utf8');
const doc = '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<style>:root{padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)}body{margin:0}img{max-width:100%}[hidden]{display:none!important}</style>\n</head>\n<body>\n' + body + '\n</body>\n</html>\n';
fs.writeFileSync(path.join(root, 'index.html'), doc);
fs.unlinkSync(path.join(root, 'dist-body.html'));
console.log('index.html written');
