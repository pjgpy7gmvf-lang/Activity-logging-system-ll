import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

/**
 * Converts OKLCH color strings in CSS to standard RGB / RGBA strings.
 * Tailwind CSS v4 uses OKLCH by default, which html2canvas cannot parse.
 */
export function replaceOklchWithRgb(cssText: string): string {
  if (!cssText || !cssText.toLowerCase().includes('oklch')) return cssText;

  return cssText.replace(/oklch\(([^)]+)\)/gi, (_match, p1) => {
    try {
      const normalized = p1.replace(/\//g, ' / ').trim();
      const parts = normalized.split(/\s+/);
      if (parts.length < 3) return '#888888';

      const lStr = parts[0];
      const cStr = parts[1];
      const hStr = parts[2];
      let alphaStr = parts[4] || parts[3];

      const l = lStr.endsWith('%') ? parseFloat(lStr) / 100 : parseFloat(lStr);
      const c = parseFloat(cStr);
      const h = parseFloat(hStr);

      let alpha = 1;
      if (alphaStr) {
        if (alphaStr.startsWith('/')) alphaStr = alphaStr.slice(1);
        alphaStr = alphaStr.trim();
        if (alphaStr.endsWith('%')) {
          alpha = parseFloat(alphaStr) / 100;
        } else if (alphaStr) {
          alpha = parseFloat(alphaStr);
        }
      }

      if (isNaN(l) || isNaN(c) || isNaN(h)) return '#888888';

      const hRad = (h * Math.PI) / 180;
      const a = c * Math.cos(hRad);
      const b = c * Math.sin(hRad);

      const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
      const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
      const s_ = l - 0.0894841775 * a - 1.2914855480 * b;

      const l3 = l_ * l_ * l_;
      const m3 = m_ * m_ * m_;
      const s3 = s_ * s_ * s_;

      const rLin = +4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3;
      const gLin = -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3;
      const bLin = -0.0041960863 * l3 - 0.7034186147 * m3 + 1.7076147010 * s3;

      const transfer = (val: number) => {
        val = Math.max(0, Math.min(1, val));
        return val <= 0.0031308 ? 12.92 * val : 1.055 * Math.pow(val, 1 / 2.4) - 0.055;
      };

      const r = Math.round(transfer(rLin) * 255);
      const g = Math.round(transfer(gLin) * 255);
      const bComp = Math.round(transfer(bLin) * 255);

      if (isNaN(r) || isNaN(g) || isNaN(bComp)) return '#888888';

      if (alpha < 1) {
        return `rgba(${r}, ${g}, ${bComp}, ${alpha})`;
      }
      return `rgb(${r}, ${g}, ${bComp})`;
    } catch (e) {
      return '#888888';
    }
  });
}

/**
 * Converts OKLAB color strings in CSS to standard RGB / RGBA strings.
 */
export function replaceOklabWithRgb(cssText: string): string {
  if (!cssText || !cssText.toLowerCase().includes('oklab')) return cssText;

  return cssText.replace(/oklab\(([^)]+)\)/gi, (_match, p1) => {
    try {
      const normalized = p1.replace(/\//g, ' / ').trim();
      const parts = normalized.split(/\s+/);
      if (parts.length < 3) return '#888888';

      const lStr = parts[0];
      const aStr = parts[1];
      const bStr = parts[2];
      let alphaStr = parts[4] || parts[3];

      const l = lStr.endsWith('%') ? parseFloat(lStr) / 100 : parseFloat(lStr);
      let a = parseFloat(aStr);
      if (aStr.endsWith('%')) a = (a / 100) * 0.4;
      let b = parseFloat(bStr);
      if (bStr.endsWith('%')) b = (b / 100) * 0.4;

      let alpha = 1;
      if (alphaStr) {
        if (alphaStr.startsWith('/')) alphaStr = alphaStr.slice(1);
        alphaStr = alphaStr.trim();
        if (alphaStr.endsWith('%')) {
          alpha = parseFloat(alphaStr) / 100;
        } else if (alphaStr) {
          alpha = parseFloat(alphaStr);
        }
      }

      if (isNaN(l) || isNaN(a) || isNaN(b)) return '#888888';

      const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
      const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
      const s_ = l - 0.0894841775 * a - 1.2914855480 * b;

      const l3 = l_ * l_ * l_;
      const m3 = m_ * m_ * m_;
      const s3 = s_ * s_ * s_;

      const rLin = +4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3;
      const gLin = -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3;
      const bLin = -0.0041960863 * l3 - 0.7034186147 * m3 + 1.7076147010 * s3;

      const transfer = (val: number) => {
        val = Math.max(0, Math.min(1, val));
        return val <= 0.0031308 ? 12.92 * val : 1.055 * Math.pow(val, 1 / 2.4) - 0.055;
      };

      const r = Math.round(transfer(rLin) * 255);
      const g = Math.round(transfer(gLin) * 255);
      const bComp = Math.round(transfer(bLin) * 255);

      if (isNaN(r) || isNaN(g) || isNaN(bComp)) return '#888888';

      if (alpha < 1) {
        return `rgba(${r}, ${g}, ${bComp}, ${alpha})`;
      }
      return `rgb(${r}, ${g}, ${bComp})`;
    } catch (e) {
      return '#888888';
    }
  });
}

/**
 * Converts CSS color functions like color(srgb ...), color-mix(...), lab(...), lch(...), hwb(...)
 * to standard rgb() / rgba() strings for html2canvas compatibility.
 */
export function replaceColorFuncWithRgb(cssText: string): string {
  if (!cssText) return cssText;

  let text = cssText;

  // Replace color-mix(...)
  text = text.replace(/color-mix\([^;}]+\)/gi, 'rgba(128, 128, 128, 0.5)');

  // Replace color(srgb ...) or color(display-p3 ...) or color(...)
  text = text.replace(/color\(([^)]+)\)/gi, (_match, p1) => {
    try {
      const normalized = p1.replace(/\//g, ' / ').trim();
      const parts = normalized.split(/\s+/);

      let rIdx = 0, gIdx = 1, bIdx = 2;
      if (['srgb', 'display-p3', 'a98-rgb', 'prophoto-rgb', 'rec2020', 'xyz', 'srgb-linear'].includes(parts[0].toLowerCase())) {
        rIdx = 1; gIdx = 2; bIdx = 3;
      }
      if (parts.length <= bIdx) return '#888888';

      const parseVal = (str: string) => {
        if (!str) return 0;
        if (str.endsWith('%')) return (parseFloat(str) / 100) * 255;
        const val = parseFloat(str);
        return val <= 1 && val >= 0 ? val * 255 : val;
      };

      const r = Math.round(Math.max(0, Math.min(255, parseVal(parts[rIdx]))));
      const g = Math.round(Math.max(0, Math.min(255, parseVal(parts[gIdx]))));
      const bComp = Math.round(Math.max(0, Math.min(255, parseVal(parts[bIdx]))));

      let alpha = 1;
      const slashIdx = parts.indexOf('/');
      if (slashIdx !== -1 && parts[slashIdx + 1]) {
        const aStr = parts[slashIdx + 1];
        alpha = aStr.endsWith('%') ? parseFloat(aStr) / 100 : parseFloat(aStr);
      } else if (parts.length > bIdx + 1 && parts[bIdx + 1] !== '/') {
        const aStr = parts[bIdx + 1];
        alpha = aStr.endsWith('%') ? parseFloat(aStr) / 100 : parseFloat(aStr);
      }

      if (isNaN(r) || isNaN(g) || isNaN(bComp)) return '#888888';

      if (alpha < 1) {
        return `rgba(${r}, ${g}, ${bComp}, ${isNaN(alpha) ? 1 : alpha})`;
      }
      return `rgb(${r}, ${g}, ${bComp})`;
    } catch (e) {
      return '#888888';
    }
  });

  // Replace lab(...) and lch(...) and hwb(...)
  text = text.replace(/lab\([^)]+\)/gi, 'rgb(128, 128, 128)');
  text = text.replace(/lch\([^)]+\)/gi, 'rgb(128, 128, 128)');
  text = text.replace(/hwb\([^)]+\)/gi, 'rgb(128, 128, 128)');

  return text;
}

/**
 * Sanitizes a cloned document for html2canvas by replacing all OKLCH/OKLAB/color() colors in stylesheets
 * and inline styles with standard RGB.
 */
export function sanitizeClonedDocForCanvas(clonedDoc: Document): void {
  let combinedCss = '';

  // 1. Collect CSS text from main document styleSheets (includes loaded Tailwind CSS link/style elements)
  if (typeof document !== 'undefined' && document.styleSheets) {
    for (let i = 0; i < document.styleSheets.length; i++) {
      const sheet = document.styleSheets[i];
      try {
        if (sheet.cssRules) {
          for (let j = 0; j < sheet.cssRules.length; j++) {
            combinedCss += sheet.cssRules[j].cssText + '\n';
          }
        }
      } catch (e) {
        // Ignore CORS stylesheet errors if any
      }
    }
  }

  // 2. Also collect textContent from all <style> tags in clonedDoc
  const styleEls = clonedDoc.querySelectorAll('style');
  styleEls.forEach((style) => {
    if (style.textContent) {
      combinedCss += style.textContent + '\n';
    }
  });

  // 3. Replace all oklch, oklab, color(), and color space specs in combinedCss
  combinedCss = combinedCss.replace(/in\s+oklab/gi, 'in srgb').replace(/in\s+oklch/gi, 'in srgb');
  combinedCss = replaceOklchWithRgb(combinedCss);
  combinedCss = replaceOklabWithRgb(combinedCss);
  combinedCss = replaceColorFuncWithRgb(combinedCss);

  // 4. Remove all existing <style> and <link rel="stylesheet"> elements from clonedDoc to prevent html2canvas from reading unparsed CSS
  const existingStyles = clonedDoc.querySelectorAll('style, link[rel="stylesheet"]');
  existingStyles.forEach((el) => el.remove());

  // 5. Create a single new <style> element with sanitized CSS and append to head
  const newStyle = clonedDoc.createElement('style');
  newStyle.textContent = combinedCss;
  clonedDoc.head.appendChild(newStyle);

  // 6. Sanitize all elements with inline style attribute containing unsupported color functions
  const allNodes = clonedDoc.querySelectorAll('*');
  allNodes.forEach((node) => {
    const htmlEl = node as HTMLElement;
    const styleAttr = htmlEl.getAttribute('style');
    if (styleAttr) {
      const lower = styleAttr.toLowerCase();
      if (
        lower.includes('oklch') ||
        lower.includes('oklab') ||
        lower.includes('color(') ||
        lower.includes('color-mix(') ||
        lower.includes('lab(') ||
        lower.includes('lch(')
      ) {
        let text = styleAttr;
        text = text.replace(/in\s+oklab/gi, 'in srgb').replace(/in\s+oklch/gi, 'in srgb');
        text = replaceOklchWithRgb(text);
        text = replaceOklabWithRgb(text);
        text = replaceColorFuncWithRgb(text);
        htmlEl.setAttribute('style', text);
      }
    }
  });
}

interface ExportPdfOptions {
  element: HTMLElement;
  filename: string;
  orientation?: 'portrait' | 'landscape';
}

export async function generatePdfFromElement({
  element,
  filename,
  orientation = 'portrait',
}: ExportPdfOptions): Promise<void> {
  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    allowTaint: true,
    backgroundColor: '#ffffff',
    logging: false,
    onclone: (clonedDoc) => {
      sanitizeClonedDocForCanvas(clonedDoc);
    },
  });

  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF({
    orientation,
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = orientation === 'landscape' ? 297 : 210;
  const pageHeight = orientation === 'landscape' ? 210 : 297;
  const imgWidth = pageWidth;
  const imgHeight = (canvas.height * imgWidth) / canvas.width;

  let heightLeft = imgHeight;
  let position = 0;

  pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
  heightLeft -= pageHeight;

  while (heightLeft > 0) {
    position = heightLeft - imgHeight;
    pdf.addPage();
    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
    heightLeft -= pageHeight;
  }

  pdf.save(filename);
}

export async function generateImageFromElement({
  element,
  filename,
}: {
  element: HTMLElement;
  filename: string;
}): Promise<void> {
  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    allowTaint: true,
    backgroundColor: '#ffffff',
    logging: false,
    onclone: (clonedDoc) => {
      sanitizeClonedDocForCanvas(clonedDoc);
    },
  });

  const link = document.createElement('a');
  link.download = filename;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
