/**
 * 11c_docx_xml_parts.js - Pure OpenXML (.docx) XML Builders (v3.3)
 * Engineered for 100% identical rendering on Microsoft Word & LibreOffice Writer:
 * - Zero nested tables, zero floating textboxes in body
 * - Flat 1-column atomic tables with <w:cantSplit/>
 * - Merged paragraph borders (<w:pBdr> + <w:between w:val="none"/>)
 * - Clean header1.xml with optional subtle diagonal #E2E8F0 anti-photocopy watermark
 */

const DocxXmlParts = (function () {
  const W_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const R_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const WP_NS = 'http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing';
  const A_NS = 'http://schemas.openxmlformats.org/drawingml/2006/main';
  const PIC_NS = 'http://schemas.openxmlformats.org/drawingml/2006/picture';
  const V_NS = 'urn:schemas-microsoft-com:vml';
  const O_NS = 'urn:schemas-microsoft-com:office:office';

  function xmlEsc(str) {
    return String(str === undefined || str === null ? '' : str)
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  }

  function readImageDimensions(bytes, ext) {
    if (!bytes || bytes.length < 24) return { w: 320, h: 320 };
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (ext === 'png' && dv.getUint32(0, false) === 0x89504e47) {
      const w = dv.getUint32(16, false);
      const h = dv.getUint32(20, false);
      if (w > 0 && h > 0) return { w, h };
    }
    if ((ext === 'jpg' || ext === 'jpeg') && bytes[0] === 0xff && bytes[1] === 0xd8) {
      let off = 2;
      while (off + 9 < bytes.length) {
        if (bytes[off] !== 0xff) break;
        const marker = bytes[off + 1];
        const segLen = dv.getUint16(off + 2, false);
        if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
          const h = dv.getUint16(off + 5, false);
          const w = dv.getUint16(off + 7, false);
          if (w > 0 && h > 0) return { w, h };
        }
        off += 2 + segLen;
      }
    }
    return { w: 320, h: 320 };
  }

  function runXml(text, opts) {
    const o = opts || {};
    const rPr = [];
    if (o.font) rPr.push(`<w:rFonts w:ascii="${o.font}" w:hAnsi="${o.font}" w:cs="${o.font}"/>`);
    if (o.bold) rPr.push('<w:b/>');
    if (o.italic) rPr.push('<w:i/>');
    if (o.underline) rPr.push('<w:u w:val="single"/>');
    if (o.sz) rPr.push(`<w:sz w:val="${o.sz}"/><w:szCs w:val="${o.sz}"/>`);
    if (o.color) rPr.push(`<w:color w:val="${o.color}"/>`);
    const prTag = rPr.length ? `<w:rPr>${rPr.join('')}</w:rPr>` : '';
    return `<w:r>${prTag}<w:t xml:space="preserve">${xmlEsc(text)}</w:t></w:r>`;
  }

  function richRunsXml(markupText, baseOpts) {
    const src = String(markupText || '');
    const tokens = src.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
    const out = [];
    for (let i = 0; i < tokens.length; i++) {
      const tk = tokens[i];
      if (!tk) continue;
      if (tk.startsWith('**') && tk.endsWith('**') && tk.length > 4) {
        out.push(runXml(tk.slice(2, -2), Object.assign({}, baseOpts, { bold: true })));
      } else if (tk.startsWith('*') && tk.endsWith('*') && tk.length > 2) {
        out.push(runXml(tk.slice(1, -1), Object.assign({}, baseOpts, { italic: true })));
      } else {
        out.push(runXml(tk, baseOpts));
      }
    }
    return out.join('');
  }

  function pXml(runsXmlStr, opts) {
    const o = opts || {};
    const pPr = [];
    if (o.align) pPr.push(`<w:jc w:val="${o.align}"/>`);
    if (o.keepNext) pPr.push('<w:keepNext/>');
    if (o.keepLines) pPr.push('<w:keepLines/>');
    if (o.boxBorder) {
      const sz = o.boxSz || '6';
      const pad = o.boxSpace || '4';
      pPr.push(`<w:pBdr><w:top w:val="single" w:sz="${sz}" w:space="${pad}" w:color="000000"/><w:left w:val="single" w:sz="${sz}" w:space="${pad}" w:color="000000"/><w:bottom w:val="single" w:sz="${sz}" w:space="${pad}" w:color="000000"/><w:right w:val="single" w:sz="${sz}" w:space="${pad}" w:color="000000"/><w:between w:val="none" w:sz="0" w:space="0" w:color="auto"/></w:pBdr>`);
    }
    if (o.bottomRule) {
      pPr.push('<w:pBdr><w:bottom w:val="single" w:sz="8" w:space="2" w:color="000000"/></w:pBdr>');
    }
    const before = o.before !== undefined ? o.before : 0;
    const after = o.after !== undefined ? o.after : 40;
    const line = o.line !== undefined ? o.line : 256;
    pPr.push(`<w:spacing w:before="${before}" w:after="${after}" w:line="${line}" w:lineRule="auto"/>`);
    if (o.indentLeft || o.indentRight) {
      pPr.push(`<w:ind w:left="${o.indentLeft || 0}" w:right="${o.indentRight || 0}"/>`);
    }
    if (o.sectPr) pPr.push(o.sectPr);
    return `<w:p><w:pPr>${pPr.join('')}</w:pPr>${runsXmlStr}</w:p>`;
  }

  function pageBreakXml() {
    return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
  }

  function atomicBlockTableXml(innerParagraphsXml, colWidthTwips) {
    const w = colWidthTwips || 5049;
    return [
      '<w:tbl>',
      `<w:tblPr><w:tblW w:w="${w}" w:type="dxa"/><w:tblLayout w:type="fixed"/>`,
      '<w:tblBorders><w:top w:val="none"/><w:left w:val="none"/><w:bottom w:val="none"/><w:right w:val="none"/><w:insideH w:val="none"/><w:insideV w:val="none"/></w:tblBorders>',
      '<w:tblCellMar><w:top w:w="20" w:type="dxa"/><w:left w:w="20" w:type="dxa"/><w:bottom w:w="60" w:type="dxa"/><w:right w:w="20" w:type="dxa"/></w:tblCellMar>',
      '</w:tblPr>',
      `<w:tblGrid><w:gridCol w:w="${w}"/></w:tblGrid>`,
      '<w:tr><w:trPr><w:cantSplit/></w:trPr>',
      `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/></w:tcPr>${innerParagraphsXml}</w:tc>`,
      '</w:tr></w:tbl>'
    ].join('');
  }

  function inlineImageParagraphXml(rId, docPrId, widthPx, heightPx, targetCm) {
    const maxW = Math.round((targetCm || 3.2) * 360000);
    const maxH = Math.round(3.4 * 360000);
    const ratio = (heightPx || 1) / (widthPx || 1);
    let cx = maxW;
    let cy = Math.round(cx * ratio);
    if (cy > maxH) { cy = maxH; cx = Math.round(cy / ratio); }
    const drawing = [
      '<w:r><w:drawing>',
      '<wp:inline distT="0" distB="0" distL="0" distR="0">',
      `<wp:extent cx="${cx}" cy="${cy}"/>`,
      '<wp:effectExtent l="0" t="0" r="0" b="0"/>',
      `<wp:docPr id="${docPrId}" name="Sign_${docPrId}"/>`,
      '<wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>',
      '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">',
      '<pic:pic>',
      `<pic:nvPicPr><pic:cNvPr id="${docPrId + 1000}" name="Sign_${docPrId}.png"/><pic:cNvPicPr/></pic:nvPicPr>`,
      `<pic:blipFill><a:blip r:embed="${rId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>`,
      `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>`,
      '</pic:pic></a:graphicData></a:graphic>',
      '</wp:inline></w:drawing></w:r>'
    ].join('');
    return pXml(drawing, { align: 'center', before: 40, after: 50, line: 240 });
  }

  function buildContentTypesXml(hasJpg, hasHeader) {
    return [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">',
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
      '<Default Extension="xml" ContentType="application/xml"/>',
      '<Default Extension="png" ContentType="image/png"/>',
      hasJpg ? '<Default Extension="jpeg" ContentType="image/jpeg"/><Default Extension="jpg" ContentType="image/jpeg"/>' : '',
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>',
      '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>',
      hasHeader ? '<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>' : '',
      '<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>',
      '</Types>'
    ].join('');
  }

  function buildRootRelsXml() {
    return [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>',
      '</Relationships>'
    ].join('');
  }

  function buildDocRelsXml(mediaList, hasHeader) {
    const items = [
      '<Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>',
      hasHeader ? '<Relationship Id="rIdHeader1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>' : '',
      '<Relationship Id="rIdFooter1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>'
    ];
    (mediaList || []).forEach((m) => {
      items.push(`<Relationship Id="${m.rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${m.fileName}"/>`);
    });
    return [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
      items.join(''),
      '</Relationships>'
    ].join('');
  }

  function buildStylesXml() {
    return [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      `<w:styles xmlns:w="${W_NS}">`,
      '<w:docDefaults><w:rPrDefault><w:rPr>',
      '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>',
      '<w:sz w:val="20"/><w:szCs w:val="20"/><w:color w:val="000000"/>',
      '</w:rPr></w:rPrDefault><w:pPrDefault><w:pPr>',
      '<w:spacing w:before="0" w:after="40" w:line="256" w:lineRule="auto"/>',
      '</w:pPr></w:pPrDefault></w:docDefaults>',
      '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>',
      '</w:styles>'
    ].join('');
  }

  function buildHeaderXml(brandText, watermarkOn) {
    const label = String(brandText || '').trim() || 'ENG-EXAM STUDIO · TÀI LIỆU LƯU HÀNH NỘI BỘ';
    const wmPict = watermarkOn
      ? `<w:r><w:pict><v:shapetype id="_x0000_t136" coordsize="21600,21600" o:spt="136" path="m@7,l@8,m@5,21600l@6,21600e"><v:path textpathok="t" o:connecttype="custom"/></v:shapetype><v:shape id="PowerPlusWaterMarkObject" type="#_x0000_t136" style="position:absolute;margin-left:0;margin-top:0;width:460pt;height:115pt;rotation:315;z-index:-251657216;mso-position-horizontal:center;mso-position-horizontal-relative:margin;mso-position-vertical:center;mso-position-vertical-relative:margin" fillcolor="#E2E8F0" stroked="f"><v:fill opacity=".55"/><v:textpath style="font-family:&quot;Arial&quot;;font-size:1pt" string="${xmlEsc(label.toUpperCase())}"/></v:shape></w:pict></w:r>`
      : '';
    const topBrand = brandText
      ? runXml(brandText + '  ·  Tài liệu lưu hành nội bộ', { italic: true, sz: 15, color: '94A3B8' })
      : '';
    return [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      `<w:hdr xmlns:w="${W_NS}" xmlns:v="${V_NS}" xmlns:o="${O_NS}">`,
      pXml(topBrand + wmPict, { align: 'right', before: 0, after: 0, line: 200 }),
      '</w:hdr>'
    ].join('');
  }

  function buildFooterXml(footerLabel) {
    const field = (instr) => `<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> ${instr} </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>`;
    return [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      `<w:ftr xmlns:w="${W_NS}">`,
      pXml(
        runXml((footerLabel || 'ENG-EXAM STUDIO') + '   |   Trang ', { sz: 17, color: '555555' }) +
        field('PAGE') + runXml(' / ', { sz: 17, color: '555555' }) + field('NUMPAGES'),
        { align: 'right', before: 0, after: 0, line: 220 }
      ),
      '</w:ftr>'
    ].join('');
  }

  function wrapDocumentXml(bodyInnerXml) {
    return [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      `<w:document xmlns:w="${W_NS}" xmlns:r="${R_NS}" xmlns:wp="${WP_NS}" xmlns:a="${A_NS}" xmlns:pic="${PIC_NS}">`,
      `<w:body>${bodyInnerXml}</w:body></w:document>`
    ].join('');
  }

  return {
    xmlEsc, readImageDimensions, runXml, richRunsXml, pXml, pageBreakXml,
    atomicBlockTableXml, inlineImageParagraphXml, buildContentTypesXml,
    buildRootRelsXml, buildDocRelsXml, buildStylesXml, buildHeaderXml,
    buildFooterXml, wrapDocumentXml
  };
})();

window.DocxXmlParts = DocxXmlParts;
