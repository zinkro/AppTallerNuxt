#!/bin/bash
set -e

# ═══════════════════════════════════════════════════════════════════════════════
# AppTallerNuxt - Docker Entrypoint
# SSL con Let's Encrypt centralizado (/etc/letsencrypt) - renovado por contenedor externo
# ═══════════════════════════════════════════════════════════════════════════════

# Función para validar certificados SSL (Let's Encrypt centralizado)
validate_ssl_certificates() {
    local domain="${SSL_DOMAIN:-apptaller.autovidrios.cl}"
    local letsencrypt_dir="/etc/letsencrypt/live/$domain"
    local nginx_certs="/etc/nginx/certs"
    
    echo "▶ Verificando certificados SSL para dominio: $domain"
    
    # Rutas estándar Let's Encrypt
    local cert_file="$letsencrypt_dir/fullchain.pem"
    local key_file="$letsencrypt_dir/privkey.pem"

    # Validar que el directorio y archivos existen
    if [ ! -d "$letsencrypt_dir" ]; then
        echo "❌ ERROR: Directorio de certificados no encontrado: $letsencrypt_dir"
        echo ""
        echo "  Se esperaba encontrar certificados Let's Encrypt en:"
        echo "    /etc/letsencrypt/live/$domain/"
        echo ""
        echo "  Verificar que:"
        echo "    1. El volumen /etc/letsencrypt está montado en docker-compose.yml"
        echo "    2. El contenedor de renovación (certbot/acme.sh) ha generado los certs"
        echo "    3. La variable SSL_DOMAIN=$domain es correcta"
        echo ""
        echo "  Estructura esperada:"
        echo "    /etc/letsencrypt/live/$domain/fullchain.pem"
        echo "    /etc/letsencrypt/live/$domain/privkey.pem"
        echo ""
        return 1
    fi

    if [ ! -f "$cert_file" ] || [ ! -f "$key_file" ]; then
        echo "❌ ERROR: Archivos de certificado no encontrados"
        echo "  Esperado: $cert_file"
        echo "  Esperado: $key_file"
        return 1
    fi

    echo "✓ Certificados Let's Encrypt encontrados"
    echo "  Certificado: $cert_file"
    echo "  Clave: $key_file"
    
    # Crear directorio nginx certs y symlinks
    mkdir -p "$nginx_certs"
    ln -sf "$cert_file" "$nginx_certs/fullchain.pem"
    ln -sf "$key_file" "$nginx_certs/privkey.pem"
    
    echo "✓ Symlinks creados en $nginx_certs/"
    
    # Mostrar expiración del certificado
    if command -v openssl &> /dev/null; then
        local expiry=$(openssl x509 -enddate -noout -in "$cert_file" 2>/dev/null | cut -d= -f2)
        echo "  Expira: $expiry"
    fi
    
    return 0
}


# Función para iniciar en desarrollo
start_development() {
    echo "═════════════════════════════════════════════════════════════════"
    echo "Iniciando AppTallerNuxt en modo DESARROLLO"
    echo "═════════════════════════════════════════════════════════════════"
    # Validar certificados SSL (obligatorio en producción)
    validate_ssl_certificates
    # Iniciar app
    echo ""
    echo "▶ Instalando dependencias node..."
    cd /usr/src/app
    npm install
    # Iniciar Nginx en background
    echo ""
    echo "▶ Iniciando Nginx (SSL proxy)..."
    nginx & NGINX_PID=$!
    # Iniciar Nuxt en foreground
    echo ""
    echo "▶ Iniciando Nuxt.js (desarrollo)..."
    npm run dev

}

# Función para iniciar en producción
start_production() {
    echo "═════════════════════════════════════════════════════════════════"
    echo "Iniciando AppTallerNuxt en modo PRODUCCIÓN"
    echo "═════════════════════════════════════════════════════════════════"
    echo ""
    # Iniciar Nginx en background
    echo ""
    echo "▶ Iniciando Nginx (SSL proxy)..."
    nginx & NGINX_PID=$!
    # Iniciar Nuxt en foreground
    echo "▶ Iniciando Nuxt.js (producción)..."
    echo ""
    cd /usr/src
    exec node .output/server/index.mjs
}

# Determinar modo de inicio basado en argumento o NODE_ENV
MODE="${1:-${NODE_ENV:-dev}}"
# Validar certificados SSL (obligatorio en producción)
if ! validate_ssl_certificates; then
    echo "❌ FATAL: Certificados SSL requeridos"
    exit 1
fi
if [ "$MODE" = "development" ] || [ "$MODE" = "dev" ]; then
    start_development
elif [ "$MODE" = "production" ] || [ "$MODE" = "prod" ]; then
    start_production
else
    echo "Uso: $0 [dev|prod]"
    echo "  dev  - Inicia en modo desarrollo (default)"
    echo "  prod - Inicia en modo producción"
    exit 1
fi
