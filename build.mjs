import {mkdir,copyFile,rm} from 'node:fs/promises';
const files=["index.html", "nightkub-wordmark.svg", "nightkub.html", "powerkub.html", "styles.css", "collections.css", "app.js", "kubik-favicon.svg", "OFL-Barlow.txt", "OFL-Manrope.txt", "robots.txt", "sitemap.xml", "404.html", "mentions-legales.html", "conditions-utilisation.html", "barlow-600.woff2", "barlow-700.woff2", "manrope-400.woff2", "manrope-500.woff2", "manrope-600.woff2", "manrope-700.woff2", "manrope-800.woff2", "nightkub-machine-480.webp", "nightkub-machine-960.webp", "powerkub-compact-480.webp", "powerkub-compact-960.webp", "powerkub-large-480.webp", "powerkub-large-601.webp", "powerkub-medium-480.webp", "powerkub-medium-960.webp", "social-kubik.jpg", "social-nightkub.jpg", "social-powerkub.jpg", "apple-touch-icon.png", "favicon-32.png", "favicon.ico"];
await rm('dist',{recursive:true,force:true});
await mkdir('dist');
for(const file of files) await copyFile(file,`dist/${file}`);
console.log(`Built ${files.length} public files.`);
