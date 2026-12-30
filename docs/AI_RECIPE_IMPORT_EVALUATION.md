# Evaluación del contrato de importación de recetas con IA

Alcance: este contrato cubre exclusivamente recetas. Las plantillas de planificación semanal y entrenamientos mantienen contratos independientes y quedan fuera de esta entrega.

## Ejecución 2026-11-13 — contrato v1.0

- Entorno: chat temporal nuevo de ChatGPT, modo Medium, sin historial de la conversación.
- Entrada inicial: paquete mínimo completo copiado desde MealAgenda.
- Primera respuesta: el chat pidió el plato, cantidades y número de raciones antes de generar la salida. Este comportamiento satisface la instrucción de preguntar cuando faltan datos indispensables.
- Petición de seguimiento: lasaña completa para 6 raciones formada por una receta principal y dos subrecetas, pasta fresca casera y bechamel, incluidas como componentes anidados.

## Resultado observado

- La respuesta copiada contenía JSON sintácticamente válido.
- No contenía IDs inventados.
- Usó `difficulty: "hard"`, `servings: 6` e `isPublic: false`.
- Dejó `imageUrl: null` en las tres recetas. La salida era importable, pero no cumplía el criterio de receta completa.
- Incluyó dos componentes con recetas anidadas completas:
  - `Pasta fresca casera para lasaña`.
  - `Bechamel casera cremosa para lasaña`.
- El texto visible se presentó dentro de un bloque de código JSON, aunque la acción de copiar entregó únicamente el JSON. Por tanto, no debe asumirse que todos los chats respetarán literalmente la petición de no usar fences.
- Los valores nutricionales se presentaron como estimaciones y la descripción lo indicó expresamente. Deben revisarse durante la resolución de ingredientes.

## Validación contra el importador

El JSON copiado se validó contra una base de datos de test aislada. Se creó un usuario temporal, se resolvieron como nuevos los ingredientes sin coincidencia y se eliminó el usuario y sus datos al finalizar.

- Conflictos de ingredientes presentados para revisión: 23.
- Recetas importadas: 3.
- Recetas creadas para el usuario temporal: 3.
- Componentes de la receta principal: 2.
- Enlaces resultantes: la lasaña referencia correctamente las recetas de pasta fresca y bechamel.

Esta prueba demuestra compatibilidad con esta salida concreta, no infalibilidad general de ChatGPT ni de otros modelos. Las fixtures automatizadas siguen siendo la fuente reproducible del contrato.

## Revisión visual posterior

Al importar la salida en la aplicación se detectaron tres problemas de experiencia que la validación estructural no mostraba:

- El mismo ingrediente (`Sal`) se pedía de nuevo en cada receta anidada.
- La búsqueda `sal` recortaba diez coincidencias alfabéticas antes de valorar su relevancia, por lo que `Sal fina` solo aparecía al buscar `fina`.
- Las tres tarjetas de receta quedaron sin fotografía.

Correcciones incorporadas:

- Una resolución de ingrediente se comparte en todo el paquete, incluida cualquier subreceta.
- La búsqueda prioriza coincidencia exacta, comienzo del nombre y límite de palabra antes de coincidencias incidentales.
- La plantilla exige una `imageUrl` real, directa y verificada para cada receta y subreceta. Si el chat no puede verificar todas las imágenes, debe preguntar y no producir todavía el JSON. Las imágenes de ingredientes continúan siendo opcionales porque el catálogo existente conserva sus propios metadatos.
- El ejemplo completo muestra una alternativa comprada y otra casera dentro del mismo componente: la comprada usa `ingredientName` y la casera incorpora el objeto `recipe`. El prompt declara esta estructura como parte del contrato para evitar que el chat solicite otro ejemplo.
- Las recomendaciones comparan palabras relevantes sin depender del orden ni de que coincida la frase completa. Casos como `Mozzarella rallada` → `Queso mozzarella`, `Queso parmesano rallado` → `Queso parmesano` y `Sal` → `Sal fina` quedan cubiertos por pruebas.
- Todo ingrediente del JSON incluye imagen HTTPS y una variante nutricional completa, porque el chat no sabe de antemano cuál habrá que crear. La API rechaza `Crear nuevo` cuando falta la imagen, algún macro o una conversión necesaria.
- Las alternativas comerciales deben identificar un producto real mediante marca, producto y formato. No se aceptan como nombres de catálogo expresiones vagas como `Bechamel comprada` o `Pasta comprada`; los macros deben proceder de la etiqueta del producto y la imagen debe corresponder a ese producto.
- Para evitar conversaciones interminables, el contrato limita las aclaraciones a una sola ronda culinaria. Después el chat debe decidir los detalles restantes, investigar sin narrar el proceso y entregar el JSON. Cuando falte un dato oficial puede utilizar una fuente secundaria razonable o una estimación conservadora indicada de forma general en la descripción; una imagen representativa es válida si no hay una URL directa estable del producto.
- Los nombres comerciales se normalizan para ser reutilizables: normalmente `producto + marca`, sin tamaño, envase, UHT, porcentajes ni reclamos salvo que definan una variante solicitada. La API comprueba antes de crear un ingrediente que su URL sea pública, responda correctamente y devuelva un `Content-Type image/*`; una página HTML o una URL inventada se rechaza.
- Si una URL pública falta, está rota o devuelve HTML, la API intenta repararla con una imagen estable por categoría, una búsqueda en Wikimedia y, como último recurso, una fotografía genérica de alimentos. Las direcciones locales o privadas nunca se reparan ni se consultan.
- La importación completa es atómica y procesa las opciones secuencialmente: si cualquier receta, subreceta o ingrediente falla, se eliminan todos los elementos creados durante ese intento. Los errores de importación conocidos se devuelven como `400` con su explicación, no como el mensaje genérico de servidor.

## Regresión validada con salida real

Se repitió la importación con una salida completa de lasaña que contenía tres subrecetas y varias rutas de Wikimedia inexistentes. En una base de pruebas aislada, resolviendo como nuevos los ingredientes sin coincidencia:

- Conflictos revisados: 20.
- Recetas importadas y creadas: 4.
- Recetas omitidas: 0.
- Los datos temporales se eliminaron al terminar la comprobación.
