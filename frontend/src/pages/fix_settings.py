path = r'G:\DCProject\frontend\src\pages\Settings.jsx'
with open(path, 'r') as f:
    content = f.read()
content = content.replace('document.getElementById(cat-doc-upload-\);', 'document.getElementById(`cat-doc-upload-\${categoryId}`);')
with open(path, 'w') as f:
    f.write(content)
print("Fixed")

