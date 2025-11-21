export function logFileUpload(file: File) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = () => {
      const arraybuffer = reader.result as ArrayBuffer;
      const bytes = new Uint8Array(arraybuffer);
      
      // Log file details
      console.log('File details:', {
        name: file.name,
        type: file.type,
        size: `${(file.size / 1024).toFixed(2)} KB`,
        lastModified: new Date(file.lastModified),
        header: Array.from(bytes.slice(0, 16)).map(b => b.toString(16).padStart(2, '0')).join(' ')
      });
      
      resolve(true);
    };
    
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file.slice(0, 16)); // Read first 16 bytes
  });
}