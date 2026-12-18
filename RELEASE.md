# Publicación 1.1.0

Revisa el nombre @mangufaf/thunder, la licencia MIT y el titular mAngo. Usa Node 24 y npm para reconstruir el paquete.

    npm ci
    npm run check
    npm pack
    npm publish ./mangufaf-thunder-1.1.0.tgz --dry-run --access public

Para publicar el artefacto revisado, inicia sesión en una cuenta con permisos sobre @mangufaf y ejecuta:

    npm whoami
    npm publish ./mangufaf-thunder-1.1.0.tgz --access public

Para probarlo antes de publicarlo, instala el archivo local en otro proyecto. El código fuente del ZIP no incluye node_modules. Mantén las credenciales fuera del proyecto. Los antiguos archivos del laboratorio no son necesarios. Usa una carpeta limpia para no mezclar las dos versiones.
