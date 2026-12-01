
import zipfile, xml.etree.ElementTree as ET

with zipfile.ZipFile(r'', 'r') as z:
    xml_content = z.read('word/document.xml')
    tree = ET.fromstring(xml_content)
    texts = [node.text for node in tree.iter() if node.text]
    print(' '.join(texts))
