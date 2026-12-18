// Language of the page (from <html lang>) and the Spanish text for everything the charts draw.
// English is the source: BG.L('English text') returns the Spanish version on the Spanish page, or the
// same text when there is no translation. Data keys (ages, household types...) stay in English in the
// data and are only translated when shown.
window.BG = window.BG || {};
BG.LANG = (document.documentElement.lang || 'en').slice(0, 2) === 'es' ? 'es' : 'en';
BG.ES = {
  // Activities (INE names, 1 and 2 digits)
  'Personal care': 'Cuidados personales', 'Sleep': 'Dormir', 'Eating and drinking': 'Comidas y bebidas', 'Other personal care': 'Otros cuidados personales',
  'Paid work': 'Trabajo remunerado', 'Main and second job': 'Trabajo principal y secundario', 'Work-related activities': 'Actividades relacionadas con el trabajo',
  'Study': 'Estudios', 'School or university': 'Colegio, instituto o universidad', 'Study in free time': 'Estudios en el tiempo libre',
  'Household and family': 'Hogar y familia', 'Cooking': 'Actividades culinarias', 'Household upkeep': 'Mantenimiento del hogar', 'Laundry and clothing care': 'Cuidado de ropa',
  'Gardening and pet care': 'Jardinería y cuidado de animales', 'Construction and repairs': 'Construcción y reparaciones', 'Shopping and services': 'Compras y servicios',
  'Household management': 'Gestiones del hogar', 'Childcare': 'Cuidado de niños', 'Help to adult household members': 'Ayuda a adultos del hogar',
  'Volunteering and meetings': 'Trabajo voluntario y reuniones', 'Volunteering for an organisation': 'Voluntariado en una organización', 'Informal help to other households': 'Ayuda informal a otros hogares',
  'Civic and religious activities': 'Actividades participativas y religiosas', 'Social life and entertainment': 'Vida social y diversión', 'Social life': 'Vida social',
  'Entertainment and culture': 'Diversión y cultura', 'Resting': 'Ocio pasivo', 'Sports and outdoor activities': 'Deportes y actividades al aire libre',
  'Physical exercise': 'Ejercicio físico', 'Productive exercise': 'Ejercicio productivo', 'Sports-related activities': 'Actividades relacionadas con el deporte',
  'Hobbies and computing': 'Aficiones e informática', 'Arts and hobbies': 'Artes y aficiones', 'Computing': 'Informática', 'Games': 'Juegos',
  'Mass media': 'Medios de comunicación', 'Reading': 'Lectura', 'Watching TV, DVDs or videos': 'Ver televisión, DVD o vídeos', 'Radio and recordings': 'Radio y grabaciones',
  'Travel and unspecified time': 'Trayectos y tiempo no especificado', 'Other travel': 'Otros trayectos', 'Commuting to and from work': 'Trayectos al trabajo',
  'Travel for study': 'Trayectos por estudios', 'Travel for household and family': 'Trayectos por hogar y familia', 'Travel for volunteering and meetings': 'Trayectos por voluntariado y reuniones',
  'Travel for social life': 'Trayectos por vida social', 'Travel for other leisure': 'Trayectos por otro ocio', 'Travel to change location': 'Trayectos por cambio de localidad',
  // The 11 groups of "A day in Spain" and "Hour by hour"
  'Meals and personal care': 'Comidas y cuidado personal', 'Mass media (mostly TV)': 'Medios (sobre todo TV)', 'Travel': 'Trayectos',
  'Sports and outdoor': 'Deporte y aire libre', 'Sports and outdoors': 'Deporte y aire libre', 'TV and other media': 'TV y otros medios',
  'Meals and care': 'Comidas y cuidado', 'Household': 'Hogar', 'Volunteering': 'Voluntariado', 'Sports': 'Deporte', 'Hobbies': 'Aficiones', 'TV and media': 'TV y medios',
  // Life course panels and screens
  'Watching TV': 'Ver televisión', 'Social media': 'Redes sociales', 'Television': 'Televisión', 'Streaming platforms': 'Plataformas de streaming', 'Online video': 'Vídeo por internet',
  'Everything else': 'Todo lo demás',
  // Ages, sexes, days
  '65 and over': '65 y más', 'All ages': 'Todas las edades', 'All, 10 and over': 'Todos, 10 y más', 'Everyone': 'Todos', 'Women': 'Mujeres', 'Men': 'Hombres',
  'Monday to Thursday': 'Lunes a jueves', 'Saturday': 'Sábado', 'Sunday': 'Domingo', 'Friday': 'Viernes',
  // Households and regions
  'Lives alone': 'Vive solo', 'Couple without children': 'Pareja sin hijos', 'Couple with children': 'Pareja con hijos', 'Single parent with children': 'Monoparental',
  'Other household': 'Otro hogar', 'Lives alone (baseline)': 'Vive solo (referencia)',
  'Spain (total)': 'España (total)', 'Balearic Islands': 'Illes Balears', 'Canary Islands': 'Canarias', 'Basque Country': 'País Vasco', 'Valencia': 'Comunitat Valenciana',
  'Catalonia': 'Cataluña', 'Andalusia': 'Andalucía',
  // Axes, legends, buttons
  'Gap': 'Brecha', '← men more': '← más los hombres', 'women more →': 'más las mujeres →', '← fewer min than alone': '← menos min que solo', 'more than alone →': 'más que solo →',
  'Sun vs Mon–Thu': 'Dom. vs L–J', '% who use it': '% que las usa', '% of people who do it on an average day (log scale) →': '% de personas que lo hacen en un día medio (escala log.) →',
  '↑ Time among those who do it': '↑ Tiempo de quienes lo hacen', 'RARE AND INTENSE': 'RARAS E INTENSAS', 'COMMON AND SHORT': 'COMUNES Y CORTAS', 'COMMON AND LONG': 'COMUNES Y LARGAS',
  'RARE AND SHORT': 'RARAS Y CORTAS', 'Minutes a day': 'Minutos al día', '% who do it': '% que lo hace', 'Minutes among those who do it': 'Minutos de quienes lo hacen',
  'Less': 'Menos', 'More (each row on its own scale)': 'Más (cada fila con su escala)', 'More (one scale for all rows)': 'Más (una escala para todas)',
  'Activity': 'Actividad', 'Play': 'Reproducir', 'Pause': 'Pausa', 'Full screen': 'Pantalla completa', 'Close': 'Cerrar', 'Click or drag to move the clock': 'Haz clic o arrastra para mover el reloj',
  'This data could not be loaded.': 'No se han podido cargar los datos.', 'no data': 'sin datos', 'Paid work is not measured at this age': 'El trabajo remunerado no se mide a esta edad',
  'not measured at this age': 'no se mide a esta edad', 'This is the baseline': 'Es la referencia',
  // Accessible chart descriptions
  'Gap in minutes a day between women and men by activity': 'Brecha en minutos al día entre mujeres y hombres por actividad',
  'Minutes a day of paid and household work by age and sex': 'Minutos al día de trabajo remunerado y del hogar por edad y sexo',
  'Minutes a day for men and women by age': 'Minutos al día de hombres y mujeres por edad',
  'Change in minutes a day compared with living alone, by household type and sex': 'Cambio en minutos al día respecto a vivir solo, por tipo de hogar y sexo',
  'Minutes a day for men and women by autonomous community': 'Minutos al día de hombres y mujeres por comunidad autónoma',
  'Stacked bars of 24 hours for each age group, split into ten activity groups': 'Barras de 24 horas por grupo de edad, divididas en grupos de actividad',
  'Minutes a day by activity on weekdays, Saturday and Sunday': 'Minutos al día por actividad de lunes a jueves, sábado y domingo',
  'Bubble chart: share of people who do each activity against minutes among those who do it; bubble area is the average minutes a day': 'Gráfico de burbujas: % de personas que hacen cada actividad frente a los minutos de quienes la hacen; el área es la media de minutos al día',
  'Minutes a day on social media by age, as main and as secondary activity': 'Minutos al día en redes sociales por edad, como actividad principal y secundaria',
  'Minutes a day on social media, television, streaming and online video by age': 'Minutos al día en redes sociales, televisión, streaming y vídeo por internet, por edad',
  'Share of people on social media through the day': '% de personas en redes sociales a lo largo del día',
  'Main activity while using social media as a secondary activity': 'Actividad principal mientras se usan las redes sociales como actividad secundaria',
  'Total work': 'Trabajo total', 'Free time': 'Tiempo libre',
  'Share of people doing each group of activities through the day, from 04:00 to 04:00': '% de personas en cada grupo de actividades a lo largo del día, de 04:00 a 04:00'
};
// Inline pair for phrases built around numbers: BG.tr('English', 'Español').
BG.tr = (en, es) => BG.LANG === 'es' ? es : en;
BG.L = (s) => BG.LANG === 'es' ? (BG.ES[s] ?? s) : s;
// Numbers: decimal comma in Spanish. d = maximum decimals.
BG.n = (v, d = 1) => v == null ? '—' : Number(v).toLocaleString(BG.LANG === 'es' ? 'es-ES' : 'en-GB', { maximumFractionDigits: d, minimumFractionDigits: 0 });
BG.n1 = (v) => v == null ? '—' : Number(v).toLocaleString(BG.LANG === 'es' ? 'es-ES' : 'en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
// "Age 16-24" / "16-24 años"; "All ages" stays a phrase.
BG.ageLabel = (a) => a === 'All ages' ? BG.L('All ages') : BG.LANG === 'es' ? BG.L(a) + ' años' : 'Age ' + a;
// Short phrases with a number inside.
BG.T = {
  en: {
    mas: (dif) => dif == null ? 'no data' : dif === 0 ? 'no difference' : (dif > 0 ? 'women' : 'men') + ' spend ' + Math.abs(Math.round(dif)) + ' min more',
    aDay: ' a day', minDay: ' min/day', doIt: '% do it', peaksAt: (age, v) => 'Peaks at ' + age + ': ' + v + ' a day',
    who: (sex, age) => (sex === 'All' ? 'Everyone' : sex) + (age === 'All ages' ? ' aged 10 and over' : age === '65 and over' ? ' aged 65 and over' : ' aged ' + age),
    at: (t) => 'At ' + t + ': ', peak: (t, v) => 'Peak ' + t + ': ' + v + '%'
  },
  es: {
    mas: (dif) => dif == null ? 'sin datos' : dif === 0 ? 'sin diferencia' : (dif > 0 ? 'las mujeres' : 'los hombres') + ' dedican ' + Math.abs(Math.round(dif)) + ' min más',
    aDay: ' al día', minDay: ' min/día', doIt: '% lo hace', peaksAt: (age, v) => 'Máximo a los ' + BG.L(age) + ': ' + v + ' al día',
    who: (sex, age) => ({ All: 'Todos', Women: 'Mujeres', Men: 'Hombres' }[sex]) + (age === 'All ages' ? ' de 10 y más años' : age === '65 and over' ? ' de 65 y más años' : ' de ' + age + ' años'),
    at: (t) => 'A las ' + t + ': ', peak: (t, v) => 'Máximo ' + t + ': ' + v + '%'
  }
}[BG.LANG];
