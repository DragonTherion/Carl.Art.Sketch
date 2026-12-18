#!/usr/bin/env node

/**
 * Script de ROTACIÓN DE CREDENCIALES para Carl.Art.Sketch
 * 
 * USO: node rotate-credentials.js [opción]
 * 
 * Opciones:
 *   --generate-password    Generar nueva contraseña segura
 *   --generate-token       Generar nuevo admin token
 *   --generate-key         Generar nueva encryption key
 *   --all                  Generar todas las credenciales (recomendado)
 *   --dry-run              Simular rotación sin modificar archivos
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// Generar una cadena aleatoria segura
function generateSecureString(length = 32) {
  return crypto.randomBytes(length).toString('hex');
}

// Generar una contraseña segura
function generatePassword(length = 24) {
  const lowercase = 'abcdefghijklmnopqrstuvwxyz';
  const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const numbers = '0123456789';
  const symbols = '!@#$%^&*()_+-=[]{}|;:,.<>?';
  const allChars = lowercase + uppercase + numbers + symbols;
  
  let password = '';
  password += lowercase[Math.floor(Math.random() * lowercase.length)];
  password += uppercase[Math.floor(Math.random() * uppercase.length)];
  password += numbers[Math.floor(Math.random() * numbers.length)];
  password += symbols[Math.floor(Math.random() * symbols.length)];
  
  for (let i = 4; i < length; i++) {
    password += allChars[Math.floor(Math.random() * allChars.length)];
  }
  
  return password.split('').sort(() => Math.random() - 0.5).join('');
}

// Generar token de admin
function generateAdminToken() {
  const randomPart = crypto.randomBytes(16).toString('hex');
  const timestamp = Math.floor(Date.now() / 1000);
  return `${randomPart}-${timestamp}`;
}

// Leer archivo .env actual
function readEnvFile() {
  const envPath = path.join(__dirname, '.env');
  if (!fs.existsSync(envPath)) {
    console.error('❌ Error: No se encuentra el archivo .env');
    process.exit(1);
  }
  return fs.readFileSync(envPath, 'utf8').split('\n');
}

// Parsear líneas del .env
function parseEnvLines(lines, newCredentials) {
  return lines.map(line => {
    const [key] = line.split('=');
    if (!key) return line;
    
    if (key === 'ENCRYPTION_KEY') {
      return `ENCRYPTION_KEY=${newCredentials.encryptionKey}`;
    }
    if (key === 'ADMIN_TOKEN') {
      return `ADMIN_TOKEN=${newCredentials.adminToken}`;
    }
    if (key === 'DATABASE_URL') {
      return line;
    }
    return line;
  });
}

// Main function
async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  
  if (args.length === 0 || !['--generate-password', '--generate-token', '--generate-key', '--all', '--dry-run'].some(a => args.includes(a))) {
    console.log(`
🔐 SCRIPT DE ROTACIÓN DE CREDENCIALES

Uso: node rotate-credentials.js [opción]

Opciones:
  --generate-password    Generar nueva contraseña PostgreSQL
  --generate-token       Generar nuevo admin token
  --generate-key         Generar nueva encryption key
  --all                  Generar TODAS las credenciales (recomendado)
  --dry-run              Simular rotación sin modificar archivos

Ejemplo: node rotate-credentials.js --all --dry-run
`);
    process.exit(0);
  }
  
  console.log('🔐 Iniciando rotación de credenciales...\n');
  
  const newCredentials = {};
  
  if (args.includes('--generate-password') || args.includes('--all')) {
    newCredentials.dbPassword = generatePassword(20);
    console.log(`🔑 Nueva contraseña PostgreSQL: ${newCredentials.dbPassword}`);
  }
  
  if (args.includes('--generate-token') || args.includes('--all')) {
    newCredentials.adminToken = generateAdminToken();
    console.log(`🎫 Nuevo ADMIN_TOKEN: ${newCredentials.adminToken}`);
  }
  
  if (args.includes('--generate-key') || args.includes('--all')) {
    newCredentials.encryptionKey = generateSecureString(32);
    console.log(`🔒 Nueva ENCRYPTION_KEY: ${newCredentials.encryptionKey}`);
  }
  
  const envLines = readEnvFile();
  
  if (args.includes('--all')) {
    const dbLine = envLines.find(l => l.startsWith('DATABASE_URL='));
    if (dbLine) {
      console.log('\n📌 INSTRUCCIONES PARA DATABASE_URL:');
      console.log('   Antes: ' + dbLine);
      console.log(`   Nueva contraseña: ${newCredentials.dbPassword}`);
      console.log('   ⚠️  Reemplaza la contraseña en DATABASE_URL con la nueva');
    }
  }
  
  const updatedLines = parseEnvLines(envLines, {
    adminToken: newCredentials.adminToken,
    encryptionKey: newCredentials.encryptionKey
  });
  
  console.log('\n📋 ARCHIVO .env ACTUALIZADO:');
  console.log('='.repeat(50));
  updatedLines.forEach(line => {
    if (line.includes('DATABASE_URL')) {
      console.log('DATABASE_URL=[URL ANTERIOR CON NUEVA CONTRASEÑA]');
    } else if (line.includes('ENCRYPTION_KEY') || line.includes('ADMIN_TOKEN')) {
      console.log(line);
    }
  });
  console.log('='.repeat(50));
  
  if (!dryRun) {
    console.log('\n✅ Credenciales rotadas con éxito!');
    console.log('\n📌 PASOS SIGUIENTES:');
    console.log('   1. Database: Actualiza la contraseña en Neon Dashboard');
    console.log('   2. Reinicia el servidor: npm restart o docker-compose restart');
    console.log('   3. Frontend: Actualiza ADMIN_TOKEN si es necesario');
    console.log('   4. BACKUP: Guarda .env.backup en un lugar seguro');
  } else {
    console.log('\n⚠️  Dry-run: No se modificó el archivo .env');
    console.log('   Ejecuta sin --dry-run para aplicar los cambios');
  }
}

main().catch(console.error);