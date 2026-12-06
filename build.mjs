import {mkdir,copyFile,rm} from 'node:fs/promises';
const files=["index.html", "nightkub-wordmark.svg", "nightkub.html", "powerkub.html", "styles.css", "collections.css", "app.js", "kubik-favicon.svg", "nightkub-machine.png", "powerkub-compact.png", "powerkub-medium.png", "powerkub-large.png", "barlow-600.ttf", "barlow-700.ttf", "manrope-400.ttf", "manrope-500.ttf", "manrope-600.ttf", "manrope-700.ttf", "manrope-800.ttf", "OFL-Barlow.txt", "OFL-Manrope.txt", "robots.txt", "sitemap.xml", "404.html"];
await rm('dist',{recursive:true,force:true});
await mkdir('dist');
for(const file of files) await copyFile(file,`dist/${file}`);
console.log(`Built ${files.length} public files.`);
