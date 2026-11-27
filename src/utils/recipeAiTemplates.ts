export const MEALAGENDA_RECIPE_IMPORT_CONTRACT_VERSION = '1.0'

export type RecipeTemplateLanguage = 'es' | 'en'
export type RecipeTemplateMode = 'minimal' | 'advanced'

const localizedContent = {
	es: {
		minimalTitle: 'Tomate aliñado',
		minimalDescription: 'Ejemplo mínimo completo con datos nutricionales por 100 g.',
		minimalInstructions:
			'1. Lavar y cortar 200 g de tomate.\n---\n2. Aliñar y servir.',
		ingredient: 'Tomate',
		raw: 'Crudo',
		advancedTitle: 'Bol de arroz con verduras',
		advancedDescription:
			'Ejemplo avanzado con una conversión, un componente opcional y una alternativa comprada o casera.',
		advancedInstructions:
			'1. Cocer el arroz según el envase.\n---\n2. Cocinar las verduras hasta que estén tiernas.\n---\n3. Montar el bol y añadir el topping elegido.',
		rice: 'Arroz',
		vegetables: 'Cebolla',
		cooked: 'Cocido',
		topping: 'Huevo opcional',
		seeds: 'Con huevo',
		sesame: 'Huevo de gallina',
		withoutTopping: 'Sin topping',
		cup: 'taza cocida',
		homemadeSauce: 'Salsa casera',
		sauce: 'Salsa de tomate',
		preparedSauce: 'Tomate frito Orlando',
		preparedTomatoSauce: 'Tomate frito Orlando',
		nestedTitle: 'Salsa de tomate casera',
		nestedDescription: 'Subreceta privada incluida sin identificadores.',
		nestedInstructions: '1. Cocinar el tomate a fuego medio hasta que la salsa espese.',
		tomato: 'Tomate triturado',
	},
	en: {
		minimalTitle: 'Seasoned tomato',
		minimalDescription: 'Complete minimal example with nutrition values per 100 g.',
		minimalInstructions:
			'1. Wash and slice 200 g of tomato.\n---\n2. Season and serve.',
		ingredient: 'Tomato',
		raw: 'Raw',
		advancedTitle: 'Rice and vegetable bowl',
		advancedDescription:
			'Advanced example with a conversion, an optional component, and a store-bought or homemade alternative.',
		advancedInstructions:
			'1. Cook the rice according to its package.\n---\n2. Cook the vegetables until tender.\n---\n3. Assemble the bowl and add the selected topping.',
		rice: 'Rice',
		vegetables: 'Onion',
		cooked: 'Cooked',
		topping: 'Optional egg',
		seeds: 'With egg',
		sesame: 'Chicken egg',
		withoutTopping: 'No topping',
		cup: 'cooked cup',
		homemadeSauce: 'Homemade sauce',
		sauce: 'Tomato sauce',
		preparedSauce: 'Orlando fried tomato',
		preparedTomatoSauce: 'Orlando fried tomato',
		nestedTitle: 'Homemade tomato sauce',
		nestedDescription: 'Private nested recipe included without identifiers.',
		nestedInstructions: '1. Cook the tomato over medium heat until the sauce thickens.',
		tomato: 'Crushed tomato',
	},
} as const

const prompts: Record<RecipeTemplateLanguage, string> = {
	es: `Quiero una receta importable en MealAgenda (contrato v${MEALAGENDA_RECIPE_IMPORT_CONTRACT_VERSION}). No tienes acceso a mi catálogo: no inventes IDs de recetas, ingredientes ni variantes. La aplicación resolverá los ingredientes por nombre y yo revisaré si se reutilizan o se crean como privados. Genera el formato MealAgenda del ejemplo, no schema.org ni JSON-LD. Los nombres y pasos pueden estar en español; usa únicamente "easy", "medium" o "hard" para difficulty. Las cantidades corresponden a la receta completa y servings indica cuántas porciones produce. Usa g o ml como unidad base y valores nutricionales por 100 g/ml del estado indicado. No mezcles datos de crudo y cocido. Los custom macros de la receta pueden quedar en null porque MealAgenda los calcula, pero NUNCA dejes incompleto un ingrediente: como no sabes cuál se creará, todos deben incluir ingredientBaseUnit, una imageUrl HTTPS directa y representativa, y al menos una variante con name, isDefault, weightFactor, calories, protein, carbs, fat y fiber numéricos. Prioriza la etiqueta oficial; si falta un dato, usa una fuente secundaria razonable o una estimación conservadora basada en un producto equivalente y deja constancia general de las estimaciones en la description de la receta. No uses null en variantes ni te detengas por un único dato ausente. Si la unidad usada en la receta no es g ni ml (por ejemplo placa, unidad, cucharada o diente), incluye conversions con unitName y gramsPerUnit. Todos los nombres deben ser reutilizables en futuras recetas: suficientemente específicos para identificar el alimento, pero sin copiar toda la ficha comercial. Para alimentos genéricos usa la denominación culinaria, estado o formato relevante. Para productos comerciales usa normalmente "producto + marca" (por ejemplo "Salsa bechamel Président" o "Placas de lasaña Barilla"). Omite tamaño, tipo de envase, UHT, porcentajes y reclamos como "sin gluten" salvo que distingan una variante nutricional que el usuario haya pedido. Están prohibidos tanto los nombres vagos como "bechamel comprada" como los nombres excesivos tipo "Salsa bechamel Président sin gluten UHT 5% materia grasa brik 500 ml". Toma los macros de una presentación concreta, pero normaliza ingredientName para que sea reutilizable. Prefiere una imagen del producto; si no encuentras una URL directa estable, usa una imagen representativa del ingrediente. El name visible de la opción también debe ser breve y claro.

FLUJO RÁPIDO OBLIGATORIO: haz como máximo UNA ronda breve de preguntas, únicamente para decisiones culinarias que cambien mucho la receta. Cuando el usuario responda, decide tú los detalles restantes con criterios razonables. Investiga en silencio: no describas búsquedas, fuentes pendientes, licencias, problemas de fibra ni el plan; no pidas permisos adicionales y no anuncies lo que harás. No bloquees la salida buscando perfección. Después de esa única ronda devuelve directamente el JSON completo. Si el plato, las raciones y las preferencias ya están claras, no hagas ninguna pregunta.

REGLAS DE COMPONENTES Y ALTERNATIVAS: components agrupa partes configurables de la receta y cada componente contiene options. Si el usuario pide elegir entre un producto comprado y uno casero, crea UN solo componente con DOS options: la opción comprada lleva ingredientName, quantity, unit y variantName; la opción casera lleva recipe con el objeto completo de la subreceta y recipeServings. No pongas ingredientName en la opción casera ni recipe en la comprada. Marca exactamente una opción con isDefault: true. Usa isOptional: false cuando haya que elegir obligatoriamente una de las alternativas; isOptional solo significa que el componente entero puede omitirse. Usa defaultEnabled: true para componentes obligatorios. Todas las subrecetas deben ir embebidas, completas y sin IDs. Esta estructura está soportada por MealAgenda: no preguntes cómo representar alternativas ni solicites otro ejemplo.

Cada objeto de receta, incluida toda subreceta anidada, debe llevar una imageUrl HTTPS directa, representativa y no nula. Las URLs del ejemplo solo ilustran el formato: no las reutilices salvo que representen realmente el plato o ingrediente solicitado. Nunca inventes una ruta a partir del nombre de un archivo. Comprueba que la URL abre una imagen real y no una página HTML; para Wikimedia usa la URL final de upload.wikimedia.org y nunca Special:Redirect/file. No uses placeholders. No es necesario demostrar la licencia ni explicar las fuentes en la respuesta. Redacta pasos cronológicos con cantidades, tiempo, temperatura y señales de cocción cuando correspondan. La receta debe llevar isPublic: false. Devuelve únicamente JSON válido, sin comentarios, explicaciones ni bloques Markdown.`,
	en: `I want a recipe that can be imported into MealAgenda (contract v${MEALAGENDA_RECIPE_IMPORT_CONTRACT_VERSION}). You cannot access my catalog, so do not invent recipe, ingredient, or variant IDs. The application will resolve ingredients by name and I will review whether they are reused or created as private ingredients. Generate the MealAgenda format shown in the example, not schema.org nor JSON-LD. Names and steps may be in English; use only "easy", "medium", or "hard" for difficulty. Quantities are totals for the whole recipe and servings is the number of portions produced. Use g or ml as the base unit and nutrition values per 100 g/ml for the stated food state. Do not mix raw and cooked data. Recipe custom macros may remain null because MealAgenda calculates them, but NEVER leave an ingredient incomplete: because you do not know which one will be created, every ingredient must include ingredientBaseUnit, a direct representative HTTPS imageUrl, and at least one variant with name and isDefault plus numeric weightFactor, calories, protein, carbs, fat, and fiber fields. Prefer the official label; when a value is missing, use a reasonable secondary source or a conservative estimate based on an equivalent product and mention estimates generally in the recipe description. Never use null in variants and do not stop because one value is missing. If the recipe unit is not g or ml (for example sheet, unit, tablespoon, or clove), include conversions with unitName and gramsPerUnit. Every ingredient name must be reusable in future recipes: specific enough to identify the food, but not a copy of the full commercial listing. For generic foods, use the culinary name plus relevant state or format. For commercial products, normally use "product + brand" (for example "Président béchamel sauce" or "Barilla lasagne sheets"). Omit package size, container, UHT, percentages, and claims such as "gluten-free" unless they distinguish a nutritional variant explicitly requested by the user. Both vague names such as "store-bought béchamel" and excessive names copied from a product listing are forbidden. Use one concrete package as the nutrition source, but normalize ingredientName for reuse. Prefer a product image; if no stable direct URL is available, use a representative image of the ingredient. Keep the option name short and clear.

MANDATORY FAST FLOW: ask at most ONE short round of questions, only for culinary choices that would materially change the recipe. After the user answers, decide every remaining detail using reasonable defaults. Research silently: do not narrate searches, pending sources, licenses, fiber problems, or your plan; do not ask for extra permissions or announce what you will do. Do not block the output while seeking perfection. After that single round, return the complete JSON directly. If the dish, servings, and preferences are already clear, ask no questions.

COMPONENT AND ALTERNATIVE RULES: components groups configurable parts of a recipe and each component contains options. When the user requests a choice between a store-bought product and a homemade one, create ONE component with TWO options: the store-bought option uses ingredientName, quantity, unit, and variantName; the homemade option uses recipe containing the complete nested recipe object plus recipeServings. Do not put ingredientName on the homemade option or recipe on the store-bought option. Mark exactly one option with isDefault: true. Use isOptional: false when one of the alternatives must be chosen; isOptional only means the whole component may be omitted. Use defaultEnabled: true for required components. Embed every nested recipe completely and without IDs. MealAgenda supports this structure: do not ask how to represent alternatives or request another example.

Every recipe object, including every nested recipe, must have a direct, representative, non-null HTTPS imageUrl. Example URLs only illustrate the format: do not reuse them unless they truly depict the requested dish or ingredient. Never invent a path from a filename. Verify that the URL opens an actual image rather than an HTML page; for Wikimedia use the final upload.wikimedia.org URL and never Special:Redirect/file. Do not use placeholders. You do not need to prove licensing or explain sources in the response. Write chronological steps with quantities, time, temperature, and doneness cues when relevant. The recipe must use isPublic: false. Return valid JSON only, with no comments, explanations, or Markdown fences.`,
}

const EXAMPLE_RECIPE_IMAGE_URL =
	'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1200&q=80'
const EXAMPLE_SAUCE_IMAGE_URL =
	'https://upload.wikimedia.org/wikipedia/commons/thumb/8/88/Bright_red_tomato_and_cross_section02.jpg/500px-Bright_red_tomato_and_cross_section02.jpg'
const EXAMPLE_RICE_IMAGE_URL =
	'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ae/Basmati_Rice_Kolkata_2011-02-11_1054.JPG/500px-Basmati_Rice_Kolkata_2011-02-11_1054.JPG'
const EXAMPLE_ONION_IMAGE_URL =
	'https://upload.wikimedia.org/wikipedia/commons/thumb/3/34/Two_colors_of_onions.jpg/500px-Two_colors_of_onions.jpg'
const EXAMPLE_EGG_IMAGE_URL =
	'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3f/Huevo_frito.jpg/500px-Huevo_frito.jpg'
const EXAMPLE_PREPARED_SAUCE_IMAGE_URL =
	'https://www.compraonline.alcampo.es/images-v3/37ea0506-72ec-4543-93c8-a77bb916ec12/15a665c3-2e3f-461c-81dd-b7af2c89517e/500x500.jpg'

function nutritionVariant(
	name: string,
	nutrition: { calories: number; protein: number; carbs: number; fat: number; fiber: number },
	isDefault = true
) {
	return {
		name,
		isDefault,
		weightFactor: 1,
		...nutrition,
	}
}

export function getRecipeJsonExample(
	language: RecipeTemplateLanguage,
	mode: RecipeTemplateMode = 'minimal'
): string {
	const text = localizedContent[language]
	const shared = {
		cookTimeMinutes: 20,
		difficulty: 'easy',
		servings: 2,
		isPublic: false,
		imageUrl: EXAMPLE_RECIPE_IMAGE_URL,
		customCalories: null,
		customProtein: null,
		customCarbs: null,
		customFat: null,
		customFiber: null,
	}

	const recipe =
		mode === 'minimal'
			? {
					title: text.minimalTitle,
					description: text.minimalDescription,
					instructions: text.minimalInstructions,
					...shared,
					ingredients: [
						{
							name: text.ingredient,
							quantity: 200,
							unit: 'g',
							ingredientBaseUnit: 'g',
							variantName: text.raw,
							imageUrl: EXAMPLE_SAUCE_IMAGE_URL,
							variants: [
								nutritionVariant(text.raw, {
									calories: 18,
									protein: 0.9,
									carbs: 3.9,
									fat: 0.2,
									fiber: 1.2,
								}),
							],
							conversions: [],
						},
					],
					components: [],
				}
			: {
					title: text.advancedTitle,
					description: text.advancedDescription,
					instructions: text.advancedInstructions,
					...shared,
					cookTimeMinutes: 35,
					ingredients: [
						{
							name: text.rice,
							quantity: 300,
							unit: 'g',
							ingredientBaseUnit: 'g',
							variantName: text.cooked,
							imageUrl: EXAMPLE_RICE_IMAGE_URL,
							variants: [
								nutritionVariant(text.cooked, {
									calories: 130,
									protein: 2.7,
									carbs: 28.2,
									fat: 0.3,
									fiber: 0.4,
								}),
							],
							conversions: [{ unitName: text.cup, gramsPerUnit: 185 }],
						},
						{
							name: text.vegetables,
							quantity: 250,
							unit: 'g',
							ingredientBaseUnit: 'g',
							variantName: text.raw,
							imageUrl: EXAMPLE_ONION_IMAGE_URL,
							variants: [
								nutritionVariant(text.raw, {
									calories: 40,
									protein: 1.1,
									carbs: 9.3,
									fat: 0.1,
									fiber: 1.7,
								}),
							],
							conversions: [],
						},
					],
					components: [
						{
							name: text.topping,
							sortOrder: 0,
							isOptional: true,
							defaultEnabled: false,
							options: [
								{
									name: text.seeds,
									isDefault: true,
									ingredientName: text.sesame,
									quantity: 50,
									unit: 'g',
									ingredientBaseUnit: 'g',
									variantName: text.raw,
									imageUrl: EXAMPLE_EGG_IMAGE_URL,
									variants: [
										nutritionVariant(text.raw, {
											calories: 143,
											protein: 12.6,
											carbs: 0.7,
											fat: 9.5,
											fiber: 0,
										}),
									],
									conversions: [],
								},
								{
									name: text.withoutTopping,
									isDefault: false,
									ingredientName: null,
									quantity: null,
									unit: null,
									variantName: null,
								},
							],
						},
						{
							name: text.sauce,
							sortOrder: 1,
							isOptional: false,
							defaultEnabled: true,
							options: [
								{
									name: text.preparedSauce,
									isDefault: true,
									ingredientName: text.preparedTomatoSauce,
									quantity: 200,
									unit: 'g',
									ingredientBaseUnit: 'g',
									variantName: text.raw,
									imageUrl: EXAMPLE_PREPARED_SAUCE_IMAGE_URL,
									variants: [
										nutritionVariant(text.raw, {
											calories: 73,
											protein: 1.1,
											carbs: 9.1,
											fat: 3.5,
											fiber: 0,
										}),
									],
									conversions: [],
								},
								{
									name: text.homemadeSauce,
									isDefault: false,
									recipeServings: 2,
									recipe: {
										title: text.nestedTitle,
										description: text.nestedDescription,
										instructions: text.nestedInstructions,
										...shared,
										imageUrl: EXAMPLE_SAUCE_IMAGE_URL,
										ingredients: [
											{
												name: text.tomato,
												quantity: 200,
												unit: 'g',
												ingredientBaseUnit: 'g',
												variantName: text.raw,
												imageUrl: EXAMPLE_SAUCE_IMAGE_URL,
												variants: [
													nutritionVariant(text.raw, {
														calories: 32,
														protein: 1.6,
														carbs: 5,
														fat: 0.3,
														fiber: 1.4,
													}),
												],
												conversions: [],
											},
										],
										components: [],
									},
								},
							],
						},
					],
				}

	return JSON.stringify(recipe, null, 2)
}

export function getRecipeAiPackage(
	language: RecipeTemplateLanguage,
	mode: RecipeTemplateMode = 'minimal'
): string {
	return `${prompts[language]}\n\n${getRecipeJsonExample(language, mode)}`
}
