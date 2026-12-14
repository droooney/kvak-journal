import { Xml, XmlElement } from 'types/xml';
import { isDefined } from 'utilities/is';

export function traverseXml(xml: Xml, callback: (element: XmlElement, type: string) => unknown) {
  xml.forEach((element) => {
    const type = getXmlElementType(element);

    if (isDefined(type)) {
      callback(element, type);
    }

    for (const key in element) {
      if (key !== ':@' && key !== '#text') {
        const children = element[key];

        if (Array.isArray(children)) {
          traverseXml(children, callback);
        }
      }
    }
  });
}

export function getXmlElementType(element: XmlElement): string | null {
  for (const key in element) {
    if (key !== ':@' && key !== '#text') {
      return key;
    }
  }

  return null;
}
