// Recibe el formulario de contacto y lo manda a la casilla de Insidetech.
// Variables en Vercel: SMTP_USER y SMTP_PASS (contraseña de aplicación de Zoho).
import nodemailer from 'nodemailer';

const DESTINO = 'hola@insidetechsas.com';
const linea = (v, max) => (typeof v === 'string' ? v : '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max);

// Freno simple por visitante; vive en la memoria de cada instancia
const recientes = new Map();
function demasiados(ip) {
  const ahora = Date.now();
  if (recientes.size > 500) recientes.clear();
  const v = (recientes.get(ip) || []).filter(t => ahora - t < 600000);
  v.push(ahora); recientes.set(ip, v);
  return v.length > 5;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'metodo' }); }
  let d;
  try { d = req.body; } catch { d = null; }
  if (!d || typeof d !== 'object') return res.status(400).json({ error: 'datos' });
  if (d.web) return res.status(200).json({ ok: true }); // campo oculto: solo lo completan los robots

  const nombre = linea(d.nombre, 100), empresa = linea(d.empresa, 120), correo = linea(d.correo, 200);
  const mensaje = (typeof d.mensaje === 'string' ? d.mensaje : '').trim().slice(0, 5000);
  if (!nombre || !mensaje || !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(correo)) return res.status(400).json({ error: 'datos' });
  if (demasiados(String(req.headers['x-real-ip'] || ''))) return res.status(429).json({ error: 'limite' });

  const { SMTP_USER: user, SMTP_PASS: pass } = process.env;
  if (!user || !pass) { console.error('Faltan SMTP_USER o SMTP_PASS'); return res.status(503).json({ error: 'envio' }); }
  const port = Number(process.env.SMTP_PORT || 465);
  try {
    await nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.zoho.com', port, secure: port === 465, auth: { user, pass },
      connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 12000,
    }).sendMail({
      from: { name: 'Web Insidetech', address: user },
      to: DESTINO,
      replyTo: { name: nombre, address: correo },
      subject: `Consulta web: ${empresa || nombre}`,
      text: `${mensaje}\n\nNombre: ${nombre}\nEmpresa: ${empresa || '-'}\nCorreo: ${correo}\n`,
    });
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error('No se pudo enviar la consulta:', e.code || '', e.responseCode || '');
    return res.status(502).json({ error: 'envio' });
  }
}
