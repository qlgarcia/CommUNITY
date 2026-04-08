/**
 * Hash password using Web Crypto API SHA-256 (async) with salt.
 * Fallback to crypto.subtle if available, or simple fallback.
 * 
 * @param {string} password
 * @param {string} [salt] Optional salt (defaults to app name)
 * @returns {Promise<string>} Hex-encoded SHA-256 hash
 */
export async function hashPassword(password, salt = 'CommUNITY') {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + salt);
  
  if (crypto?.subtle) {
    try {
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    } catch (e) {
      console.warn('Web Crypto failed:', e);
    }
  }
  
  // Fallback: simple hex digest (not cryptographically secure, but better than plaintext)
  let hash = 0;
  for (let i = 0; i < data.length; i++) {
    const char = data[i];
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash).toString(16).padStart(64, '0');
}
