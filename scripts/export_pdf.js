const puppeteer = require('puppeteer');
const path = require('path');

(async () => {
  console.log('Lancement du navigateur pour générer le PDF...');
  const browser = await puppeteer.launch({ protocolTimeout: 120000, timeout: 120000 });
  const page = await browser.newPage();
  
  // Chemin absolu vers le fichier HTML avec 3 slashes pour le protocole file
  const htmlPath = 'file:///' + path.join(__dirname, '../../Mémoire/Memoire_Viewer.html').replace(/\\/g, '/');
  
  console.log('Chargement de :', htmlPath);
  await page.goto(htmlPath, { waitUntil: 'networkidle0', timeout: 60000 });
  
  // Add a small delay to allow scripts (like Mermaid) to execute
  await new Promise(r => setTimeout(r, 4000));
  
  // Emuler le média type 'print'
  await page.emulateMediaType('print');

  // Générer le PDF
  const outputPath = path.join(__dirname, '../../Mémoire/Memoire_Final_Pagine.pdf');
  
  console.log('Génération du PDF en cours avec pagination personnalisée...');
  await page.pdf({
    path: outputPath,
    format: 'A4',
    printBackground: true,
    displayHeaderFooter: true,
    // Header vide
    headerTemplate: '<span></span>',
    // Footer avec uniquement le numéro de page au centre
    footerTemplate: `
      <div style="width: 100%; font-size: 11px; font-family: 'Times New Roman', serif; text-align: center; color: #333;">
        <span class="pageNumber"></span>
      </div>
    `,
    margin: {
      top: '2.5cm',
      bottom: '2.5cm',
      left: '2.5cm',
      right: '2.5cm'
    }
  });

  console.log('✅ PDF généré avec succès ! Sauvegardé sous :', outputPath);
  await browser.close();
})();
