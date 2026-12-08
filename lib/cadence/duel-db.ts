import { env } from 'cloudflare:workers';
export function duelDb(){const db=(env as unknown as {DB?:D1Database}).DB;if(!db)throw new Error('DUELS_UNAVAILABLE');return db}
export async function digest(value:string){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')}
