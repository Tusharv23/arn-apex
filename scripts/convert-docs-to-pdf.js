/**
 * Convert Markdown Documentation to PDF
 * 
 * Requirements:
 * npm install markdown-pdf
 * 
 * Usage:
 * node scripts/convert-docs-to-pdf.js
 */

const fs = require('fs');
const path = require('path');
const markdownpdf = require('markdown-pdf');

const docsDir = path.join(__dirname, '../docs');
const outputDir = path.join(__dirname, '../docs/pdf');

// Create output directory if it doesn't exist
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

// Get all markdown files
const markdownFiles = fs.readdirSync(docsDir)
  .filter(file => file.endsWith('.md'))
  .map(file => path.join(docsDir, file));

console.log(`Found ${markdownFiles.length} markdown files to convert...`);

// Convert each file
markdownFiles.forEach((mdFile, index) => {
  const fileName = path.basename(mdFile, '.md');
  const pdfFile = path.join(outputDir, `${fileName}.pdf`);
  
  console.log(`Converting ${index + 1}/${markdownFiles.length}: ${fileName}.md`);
  
  markdownpdf()
    .from(mdFile)
    .to(pdfFile, () => {
      console.log(`✓ Created: ${fileName}.pdf`);
      
      if (index === markdownFiles.length - 1) {
        console.log('\n✅ All files converted successfully!');
        console.log(`PDFs saved to: ${outputDir}`);
      }
    });
});
