"""Builds es/index.html (Spanish) from index.html (English): same structure, data links and charts,
with every text fragment translated. Run from the repository root after editing index.html:

    python3 scripts/build_es.py

Fails, without writing, if a text fragment of index.html has no translation below.
"""
import re, sys

EN = open('index.html', encoding='utf-8').read()

TR = {
'Time use in Spain · INE 2024-2025': 'Empleo del tiempo en España · INE 2024-2025',
'The gender gap': 'La brecha de género', 'A day in Spain': 'Un día en España', 'Hour by hour': 'Hora a hora', 'Social media': 'Redes sociales',
'Life course': 'Ciclo de vida', 'Weekdays vs weekend': 'Entre semana y fin de semana', 'Common or intense': 'Comunes o intensas', 'All activities by age': 'Todas las actividades por edad',
'INE · Time Use Survey 2024-2025': 'INE · Encuesta de Empleo del Tiempo 2024-2025',
'The gender gap in time use in Spain': 'La brecha de género en el uso del tiempo en España',
'Women spend ': 'Las mujeres dedican ',
' more minutes a day than men on household and family care; men spend ': ' minutos más al día que los hombres al hogar y la familia; los hombres, ',
' more on paid work. In total, women work ': ' más al trabajo remunerado. En total, las mujeres trabajan ',
' minutes more a day and have ': ' minutos más al día y tienen ',
' fewer minutes of free time.': ' minutos menos de tiempo libre.',
'Minutes a day, averaged over everyone aged 10 and over, whether or not they did the activity.': 'Minutos al día, de media entre todas las personas de 10 y más años, hayan hecho o no la actividad.',
'Paid work': 'Trabajo remunerado', 'Men': 'Hombres', 'min': 'min', 'Women': 'Mujeres', 'Men: ': 'Hombres: ', ' min more a day': ' min más al día',
'Household and family': 'Hogar y familia', 'Women: ': 'Mujeres: ', 'Total work (paid + household)': 'Trabajo total (remunerado + hogar)',
'Free time (social life, sport, hobbies and media)': 'Tiempo libre (vida social, deporte, aficiones y medios)',
'Which activities make up the gap?': '¿Qué actividades forman la brecha?',
'Extra minutes a day spent by women (right) or by men (left).': 'Minutos más al día que dedican las mujeres (derecha) o los hombres (izquierda).',
'Main groups': 'Grandes grupos', 'Specific activities': 'Actividades concretas', 'Men spend more time': 'Más tiempo los hombres', 'Women spend more time': 'Más tiempo las mujeres',
'Who does each household task?': '¿Quién hace cada tarea del hogar?',
'The gap comes mostly from how many people do each task: men who do a task spend about as long on it as women. % = share of people who did it on an average day.':
  'La brecha viene sobre todo de cuántas personas hacen cada tarea: los hombres que la hacen le dedican casi lo mismo que las mujeres. % = personas que la hicieron en un día medio.',
'Task': 'Tarea', 'Men who do it (%)': 'Hombres que la hacen (%)', 'Women who do it (%)': 'Mujeres que la hacen (%)',
'Min/day, men who do it': 'Min/día, hombres que la hacen', 'Min/day, women who do it': 'Min/día, mujeres que la hacen',
'The gap across the life course': 'La brecha a lo largo de la vida',
'At 16 to 24, women already spend ': 'Ya de 16 a 24 años las mujeres dedican ',
' more minutes a day on the household, and the gap persists after 65: ': ' minutos más al día al hogar, y la brecha sigue después de los 65: ',
' minutes. At 25 to 44, the child-rearing years, women spend ': ' minutos. De 25 a 44, los años de crianza, las mujeres dedican ',
' minutes a day on childcare and men ': ' minutos al día al cuidado de niños y los hombres ',
'Paid and household work by age (minutes a day)': 'Trabajo remunerado y del hogar por edad (minutos al día)',
'Dark shade: household and family · Light shade: paid work': 'Tono oscuro: hogar y familia · Tono claro: trabajo remunerado',
'Compare by age:\n      ': 'Comparar por edad:\n      ', 'Total work': 'Trabajo total', 'Free time': 'Tiempo libre', 'Cooking': 'Cocinar',
'Household upkeep': 'Mantenimiento del hogar', 'Laundry and clothing care': 'Cuidado de ropa', 'Childcare': 'Cuidado de niños', 'Physical exercise': 'Ejercicio físico',
'Games': 'Juegos', 'Watching TV': 'Ver televisión',
'Gap: extra minutes, in the colour of whoever spends more time': 'Brecha: minutos de más, en el color de quien dedica más tiempo',
'What changes when living as a couple': 'Qué cambia al vivir en pareja',
'Across all ages, men in couples without children seem to do less paid work than men living alone (': 'Sumando todas las edades, los hombres en pareja sin hijos parecen hacer menos trabajo remunerado que los que viven solos (',
' vs ': ' frente a ', ' min a day), with a larger household gap (': ' min al día), con una brecha mayor en el hogar (',
'). That is mostly age: ': '). Es sobre todo la edad: el ', '% of them are 65 or over, against ': '% de ellos tiene 65 años o más, frente al ', '% of men living alone.': '% de los que viven solos.',
'Within one age group the picture changes. At 25 to 44, men in couples without children do ': 'Dentro de un mismo grupo de edad la imagen cambia. De 25 a 44 años, los hombres en pareja sin hijos hacen ',
' min of paid work a day, against ': ' min de trabajo remunerado al día, frente a ', ' living alone. The household gap is ': ' los que viven solos. La brecha en el hogar es de ',
' min living alone, ': ' min viviendo solo, ', ' in a couple without children and ': ' en pareja sin hijos y ', ' in a couple with children.': ' en pareja con hijos.',
'Compare by household type:\n      ': 'Comparar por tipo de hogar:\n      ', 'Age:\n      ': 'Edad:\n      ', 'All ages': 'Todas las edades', '65 and over': '65 y más',
'Bars: minutes a day more (or fewer) than people of the same sex living alone. Gap: extra minutes of whoever spends more, in their colour.':
  'Barras: minutos al día más (o menos) que las personas del mismo sexo que viven solas. Brecha: minutos de más de quien dedica más, en su color.',
'"Other household" includes, for example, people living with parents or other relatives. Figures by age come from the ': '«Otro hogar» incluye, por ejemplo, a quienes viven con sus padres u otros familiares. Las cifras por edad salen de los ',
'INE 2024-2025 microdata': 'microdatos del INE 2024-2025', 'datos_2425.zip': 'datos_2425.zip',
'); for all ages they match INE table 83241. † = fewer than 100 people in the sample. These are different people, not the same people before and after moving in together.':
  '); para todas las edades coinciden con la tabla 83241 del INE. † = menos de 100 personas en la muestra. Son personas distintas, no las mismas antes y después de irse a vivir juntas.',
'By autonomous community': 'Por comunidad autónoma',
"Across Spain's 17 autonomous communities, the gap in household and family care ranges from ": 'Entre las 17 comunidades autónomas, la brecha en hogar y familia va de ',
' minutes in ': ' minutos en ', ' to ': ' a ', ' in ': ' en ', 'Compare by region:\n      ': 'Comparar por comunidad:\n      ',
'Sports and outdoor activities': 'Deportes y aire libre', 'Mass media': 'Medios de comunicación',
'* Small samples: read with caution. Left out of the text above.': '* Muestras pequeñas: leer con cautela. No se incluyen en el texto de arriba.',
'Definitions and source': 'Definiciones y fuente', 'Minutes a day': 'Minutos al día',
'Averaged over everyone aged 10 and over, including people who did not do the activity that day.': 'Media entre todas las personas de 10 y más años, incluidas las que no hicieron la actividad ese día.',
'% who do it': '% que lo hace', 'Share of people who did the activity at some point that day.': 'Personas que hicieron la actividad en algún momento del día.',
'Minutes of those who do it': 'Minutos de quienes lo hacen',
'Average daily time among only the people who did the activity (DMD in INE tables).': 'Tiempo medio diario solo de quienes hicieron la actividad (DMD en las tablas del INE).',
'Paid work plus household and family care.': 'Trabajo remunerado más hogar y familia.',
'Social life and entertainment, sports and outdoor activities, hobbies and computing, and mass media.': 'Vida social y diversión, deportes y aire libre, aficiones e informática, y medios de comunicación.',
'Source': 'Fuente',
'INE tables 83237 (sex and age), 83241 (household type) and 83259 (autonomous community). Activity names are translated from Spanish.':
  'Tablas del INE 83237 (sexo y edad), 83241 (tipo de hogar) y 83259 (comunidad autónoma).',
'Microdata': 'Microdatos', 'Household type by age uses the 2024-2025 microdata from the ': 'El tipo de hogar por edad usa los microdatos 2024-2025 de la ',
'INE microdata page': 'página de microdatos del INE',
"), each diary weighted by day type (Monday to Thursday 4/7; Friday, Saturday and Sunday 1/7 each), which reproduces INE's tables.":
  '), con cada diario ponderado por tipo de día (lunes a jueves 4/7; viernes, sábado y domingo 1/7 cada uno), lo que reproduce las tablas del INE.',
'A day in Spain, by age': 'Un día en España, por edad',
'Each bar is an average 24-hour day. At 10 to 15, school and homework take ': 'Cada barra es un día medio de 24 horas. De 10 a 15 años, el colegio y los deberes ocupan ',
' a day. At 25 to 44, study drops to ': ' al día. De 25 a 44, los estudios bajan a ', ' and paid work takes ': ' y el trabajo remunerado ocupa ',
'. From 65, paid work almost disappears (': '. Desde los 65, el trabajo remunerado casi desaparece (', ') and media, mostly TV, fill ': ') y los medios, sobre todo la televisión, llenan ',
', three times as much as at 10 to 15. Sleep barely moves: from ': ', el triple que de 10 a 15 años. El sueño apenas cambia: de ', ' at 45 to 64 to ': ' a los 45-64 años a ', ' at 10 to 15.': ' a los 10-15.',
'Averaged over everyone in each age group, whether or not they did the activity. Source: INE, table 83237.': 'Media de todas las personas de cada grupo de edad, hayan hecho o no la actividad. Fuente: INE, tabla 83237.',
'How the 24 hours are spent at each age': 'Cómo se reparten las 24 horas en cada edad',
'Hours a day per activity group, with sleep on its own. Click the legend or a segment to highlight an activity.': 'Horas al día por grupo de actividad, con el sueño aparte. Haz clic en la leyenda o en un tramo para resaltar una actividad.',
'Everyone': 'Todos',
'Paid work is not measured at 10 to 15. Bars may be a minute or two off 24 h because INE rounds each group. Meals and personal care: eating, hygiene and other personal care.':
  'El trabajo remunerado no se mide de 10 a 15 años. Las barras pueden desviarse un minuto o dos de 24 h porque el INE redondea cada grupo. Comidas y cuidado personal: comer, higiene y otros cuidados personales.',
'Show as a table (hours and minutes a day)': 'Ver como tabla (horas y minutos al día)',
'INE · Time Use Survey 2024-2025 · microdata': 'INE · Encuesta de Empleo del Tiempo 2024-2025 · microdatos',
'What is Spain doing right now?': '¿Qué está haciendo España ahora?',
'Move the clock through an average day. Half the population aged 10 and over sleeps until just before 08:00. At 11:50, ':
  'Mueve el reloj a lo largo de un día medio. La mitad de la población de 10 y más años duerme hasta poco antes de las 08:00. A las 11:50 trabaja el ',
'% are working, the peak for paid work. Lunch peaks at 14:40 (': '%, el máximo del trabajo remunerado. La comida llega a su máximo a las 14:40 (',
'% eating or in personal care) and television at 22:20 (': '% comiendo o en cuidado personal) y la televisión a las 22:20 (', '%). By 23:30, ': '%). A las 23:30 duerme el ', '% are asleep.': '%.',
'Age ': 'Edad ', 'All, 10 and over': 'Todos, 10 y más', 'Play': 'Reproducir', 'Everyone aged 10 and over': 'Todos de 10 y más años',
'08:00 · waking up': '08:00 · despertar', '11:50 · work': '11:50 · trabajo', '14:40 · lunch': '14:40 · comida', '18:00 · rush hour': '18:00 · hora punta',
'22:20 · television': '22:20 · televisión', '23:30 · bedtime': '23:30 · a dormir',
'Dinner in front of the TV counts under whichever the person noted as the main activity. Meals and personal care includes washing and dressing; TV and other media includes streaming, online video, radio and reading. The chart is smoothed over 50 minutes, as people tend to note activities on the hour; the list shows exact ten-minute values.':
  'Cenar viendo la tele cuenta como lo que la persona anotó como actividad principal. Comidas y cuidado personal incluye asearse y vestirse; TV y otros medios incluye streaming, vídeo por internet, radio y lectura. El gráfico está suavizado en 50 minutos, porque la gente suele anotar en horas en punto; la lista da los valores exactos de cada franja de diez minutos.',
'How this is measured': 'Cómo se mide', 'Diary': 'Diario',
"Each person records one day in 144 ten-minute slots (04:00 to 04:00), noting the main activity in each. Percentages are the share of people whose main activity in that slot is in the group: INE's ten main groups, with sleep on its own.":
  'Cada persona anota un día en 144 franjas de diez minutos (de 04:00 a 04:00), con la actividad principal de cada una. Los porcentajes son las personas cuya actividad principal en esa franja está en el grupo: los diez grandes grupos del INE, con el sueño aparte.',
'Weighting': 'Ponderación',
"By the person's factor (FACTORF) and day type (Monday to Thursday 4/7; Friday, Saturday and Sunday 1/7 each), giving an average day of the week. Sample: about 34,000 diaries.":
  'Por el factor de la persona (FACTORF) y el tipo de día (lunes a jueves 4/7; viernes, sábado y domingo 1/7 cada uno), lo que da un día medio de la semana. Muestra: unos 34.000 diarios.',
'INE 2024-2025 microdata (': 'Microdatos del INE 2024-2025 (',
'); scripts/microdatos_reloj.py rebuilds data/reloj_2425.json from it.': '); scripts/microdatos_reloj.py genera data/reloj_2425.json a partir de ellos.',
'Social media: an activity of the young': 'Redes sociales: cosa de jóvenes',
'At 16 to 24, ': 'De 16 a 24 años, el ', '% use social media on an average day, for ': '% usa redes sociales en un día medio, durante ',
' among those who do. Averaged over everyone that age it is ': ' entre quienes las usan. De media entre todos los de esa edad son ',
' a day: more than television (': ' al día: más que la televisión (', ') and about as much as streaming (': ') y casi tanto como el streaming (',
'). Use falls fast with age: from 65, only ': '). El uso cae rápido con la edad: desde los 65 solo las usa el ', '% use it, and television takes ': '%, y la televisión ocupa ',
'In this survey social media is its own activity (code 516, within "Social life"), separate from television, streaming and online video. Computed from the 2024-2025 microdata.':
  'En esta encuesta las redes sociales son una actividad propia (código 516, dentro de «Vida social»), separada de la televisión, el streaming y el vídeo por internet. Calculado con los microdatos 2024-2025.',
'Use it on an average day, age 16-24': 'Las usa en un día medio, 16-24 años', 'All ages: ': 'Todas las edades: ',
'Time among those who use it, 16-24': 'Tiempo de quienes las usan, 16-24', 'Averaged over everyone aged 16-24': 'Media de todos los de 16-24',
' a day': ' al día', 'Time using a digital device, 16-24': 'Tiempo con un dispositivo digital, 16-24', ' a day, for any activity': ' al día, para cualquier actividad',
'Social media by age': 'Redes sociales por edad',
'Minutes a day, averaged over everyone in each age group. Dark: social media as the main activity; light: while doing something else, such as watching TV, eating or sitting in class. Right: % who used it that day.':
  'Minutos al día, de media en cada grupo de edad. Oscuro: redes como actividad principal; claro: mientras se hace otra cosa, como ver la tele, comer o estar en clase. A la derecha: % que las usó ese día.',
'Main activity': 'Actividad principal', 'While doing something else': 'Mientras se hace otra cosa',
'Social media and other screens': 'Redes sociales y otras pantallas',
'Minutes a day as main activity, averaged over everyone; social media also includes secondary time. Television, streaming and online video make up INE\'s "Watching TV" group.':
  'Minutos al día como actividad principal, de media entre todos; las redes incluyen también el tiempo como actividad secundaria. Televisión, streaming y vídeo por internet forman el grupo «Ver televisión» del INE.',
'What people are doing while on social media': 'Qué se hace mientras se usan las redes',
'Main activity at the time, as a share of time on social media as a secondary activity.': 'Actividad principal en ese momento, como % del tiempo en redes como actividad secundaria.',
'Age: ': 'Edad: ', 'When in the day': 'A qué hora',
'% of people on social media (main or secondary activity) at each moment, 04:00 to 04:00. Dashed line: everyone, all ages.':
  '% de personas en redes sociales (actividad principal o secundaria) en cada momento, de 04:00 a 04:00. Línea discontinua: todos, todas las edades.',
'Smoothed with a 30-minute moving average.': 'Suavizado con una media móvil de 30 minutos.',
'Each person records one day in ten-minute slots: main activity, any secondary activity and whether they used a digital device. Social media is code 516, "Tiempo dedicado a redes sociales".':
  'Cada persona anota un día en franjas de diez minutos: actividad principal, actividad secundaria y si usó un dispositivo digital. Las redes sociales son el código 516, «Tiempo dedicado a redes sociales».',
'Why the figures can look low': 'Por qué las cifras pueden parecer bajas',
'Diaries miss quick phone checks, so phone-tracking studies usually find more. The digital device question covers any use of a phone, tablet or computer, including for work and study: a broader measure of screen time.':
  'Los diarios no recogen los vistazos rápidos al móvil, así que los estudios que miden el uso del teléfono suelen dar más. La pregunta del dispositivo digital cubre cualquier uso de móvil, tableta u ordenador, también para trabajar o estudiar: una medida más amplia del tiempo de pantalla.',
"By the person's factor (FACTORF) and day type (Monday to Thursday 4/7; Friday, Saturday and Sunday 1/7 each), which reproduces INE's tables. Sample: about 34,000 diaries, 3,300 of them at 16 to 24.":
  'Por el factor de la persona (FACTORF) y el tipo de día (lunes a jueves 4/7; viernes, sábado y domingo 1/7 cada uno), lo que reproduce las tablas del INE. Muestra: unos 34.000 diarios, 3.300 de ellos de 16 a 24 años.',
'); scripts/microdatos_redes.py rebuilds data/redes_2425.json from it.': '); scripts/microdatos_redes.py genera data/redes_2425.json a partir de ellos.',
'The life course, activity by activity': 'El ciclo de vida, actividad a actividad',
'Sleep dips in the working years, from ': 'El sueño baja en la edad laboral, de ', ' at 10 to 15 to ': ' a los 10-15 años a ', ' at 45 to 64, and recovers to ': ' a los 45-64, y vuelve a ',
' from 65. Television rises with every age group, from ': ' desde los 65. La televisión sube en cada grupo de edad, de ', ' at 16 to 24 to ': ' a los 16-24 a ',
' from 65. Childcare is concentrated at 25 to 44 (': ' desde los 65. El cuidado de niños se concentra de 25 a 44 (', '), games belong to childhood (': '), los juegos son cosa de la infancia (',
' at 10 to 15), social life peaks at 16 to 24 (': ' a los 10-15), la vida social alcanza su máximo de 16 a 24 (', ') and exercise is highest after 65 (': ') y el ejercicio es mayor desde los 65 (',
'Six activities across five age groups': 'Seis actividades en cinco grupos de edad',
'Each panel has its own scale: compare shapes, not heights.': 'Cada panel tiene su propia escala: compara formas, no alturas.',
'Women and men': 'Mujeres y hombres', '(when "Women and men" is selected)': '(con «Mujeres y hombres» seleccionado)',
'Weekdays and weekends': 'Entre semana y fin de semana', 'Paid work falls from ': 'El trabajo remunerado baja de ', ' a day Monday to Thursday to ': ' al día de lunes a jueves a ',
' on Sunday. Much of that time goes to sleep (': ' el domingo. Gran parte de ese tiempo va al sueño (', ' on weekdays, ': ' entre semana, ',
' on Sunday) and to social life, which more than doubles on Saturday (': ' el domingo) y a la vida social, que se duplica con creces el sábado (', ' against ': ' frente a ',
'). Television peaks on Sunday (': '). La televisión llega a su máximo el domingo (',
'Averaged over everyone, whether or not they did the activity. Source: INE, table 83239 (by day type and age; not split by sex).': 'Media de todas las personas, hayan hecho o no la actividad. Fuente: INE, tabla 83239 (por tipo de día y edad; sin desglose por sexo).',
'How activities change at the weekend': 'Cómo cambian las actividades el fin de semana',
'Change from the Monday–Thursday level (grey dot at zero), so long activities like sleep don\'t squeeze the rest; "Minutes a day" shows absolute values. Sorted by the change on Sunday, biggest gains at the top. Friday is in the tooltip.':
  'Cambio respecto al nivel de lunes a jueves (punto gris en cero), para que actividades largas como dormir no aplasten al resto; «Minutos al día» muestra valores absolutos. Ordenado por el cambio del domingo, las que más suben arriba. El viernes aparece al pasar el ratón.',
'Change from Mon–Thu': 'Cambio vs lun.–jue.', 'Monday to Thursday': 'Lunes a jueves', 'Saturday': 'Sábado', 'Sunday': 'Domingo',
'"Specific activities" leaves out those that change by under 5 minutes.': '«Actividades concretas» omite las que cambian menos de 5 minutos.',
'Common and short, or rare and intense': 'Comunes y cortas, o raras e intensas', 'Some activities are common and short: ': 'Algunas actividades son comunes y cortas: el ',
'% cook on an average day, for ': '% cocina en un día medio, durante ', '. Others are rare but long: only ': '. Otras son raras pero largas: solo el ',
'% do paid work on a given day (counting weekends and people without a job), for ': '% hace trabajo remunerado en un día cualquiera (contando fines de semana y personas sin empleo), durante ',
'. Childcare is similar: ': '. El cuidado de niños es parecido: el ', ' each.': ' cada uno.',
"Source: INE, table 83237. Time among those who do it = INE's average daily duration (DMD).": 'Fuente: INE, tabla 83237. Tiempo de quienes lo hacen = duración media diaria del INE (DMD).',
'How many people do each activity, and for how long': 'Cuánta gente hace cada actividad, y durante cuánto tiempo',
'Each bubble is one of 39 activities. Across: % who do it on an average day. Up: time among those who do it. Area: average over everyone. Dashed lines: medians.':
  'Cada burbuja es una de 39 actividades. Horizontal: % que la hace en un día medio. Vertical: tiempo de quienes la hacen. Área: media entre todos. Líneas discontinuas: medianas.',
'Colours follow the groups in "A day in Spain"; click the legend to highlight one. Hover for unlabelled bubbles.': 'Los colores siguen los grupos de «Un día en España»; haz clic en la leyenda para resaltar uno. Pasa el ratón por las burbujas sin etiqueta.',
'Every activity by age': 'Todas las actividades por edad',
'All 39 activities at once. By default each row has its own colour scale, so the darkest cell marks the age at which that activity peaks. Switch to "One scale" to compare activities with each other.':
  'Las 39 actividades a la vez. Por defecto cada fila tiene su propia escala de color, así que la celda más oscura marca la edad en la que esa actividad llega a su máximo. Cambia a «Una escala» para comparar actividades entre sí.',
'Source: INE, table 83237.': 'Fuente: INE, tabla 83237.', 'Show: ': 'Mostrar: ', 'Minutes a day (everyone)': 'Minutos al día (todos)',
'Minutes among those who do it': 'Minutos de quienes lo hacen', 'Each row': 'Cada fila', 'One scale': 'Una escala',
'With "Each row", rows under 5 minutes are faded, as their own scale would exaggerate tiny differences. "One scale" is square-root, so small activities stay visible next to sleep. Paid work is not measured at 10 to 15 (—).':
  'Con «Cada fila», las filas de menos de 5 minutos aparecen atenuadas, porque su propia escala exageraría diferencias mínimas. «Una escala» es de raíz cuadrada, para que las actividades pequeñas se vean junto al sueño. El trabajo remunerado no se mide de 10 a 15 años (—).',
'Data: ': 'Datos: ',
'What is Spain doing right now? · INE Time Use Survey 2024-2025': '¿Qué está haciendo España ahora? · INE, Encuesta de Empleo del Tiempo 2024-2025', 'Full screen': 'Pantalla completa',
'An average day of the week · Source: INE, Time Use Survey 2024-2025 (microdata)': 'Un día medio de la semana · Fuente: INE, Encuesta de Empleo del Tiempo 2024-2025 (microdatos)', 'INE': 'INE',
", Encuesta de Empleo del Tiempo 2024-2025. Source tables, microdata extracts and the scripts that build them are in this site's repository.":
  ', Encuesta de Empleo del Tiempo 2024-2025. Las tablas, los extractos de microdatos y los scripts que los generan están en el repositorio de esta web.',
# attributes
'width=device-width, initial-scale=1': 'width=device-width, initial-scale=1',
'How women and men in Spain split their day between paid work, household and family care and free time, by age, household type and region. INE Time Use Survey 2024-2025.':
  'Cómo reparten su día mujeres y hombres en España entre trabajo remunerado, hogar y familia y tiempo libre, por edad, tipo de hogar y comunidad. Encuesta de Empleo del Tiempo 2024-2025 del INE.',
'Language': 'Idioma', 'Sections': 'Secciones', 'Level of detail': 'Nivel de detalle', 'Activity to compare by age': 'Actividad a comparar por edad',
'Activity to compare by household type': 'Actividad a comparar por tipo de hogar', 'Age group to compare by household type': 'Grupo de edad para comparar por tipo de hogar',
'Activity to compare by autonomous community': 'Actividad a comparar por comunidad autónoma', 'Population': 'Población', 'Age group': 'Grupo de edad', 'Time of day': 'Hora del día',
'Jump to a moment': 'Ir a un momento', 'Share of people doing each activity at the selected time': '% de personas en cada actividad a la hora elegida',
'Age group for what people are doing while on social media': 'Grupo de edad para lo que se hace mientras se usan las redes',
'Age group for social media through the day': 'Grupo de edad para las redes a lo largo del día', 'Lines': 'Líneas', 'Values': 'Valores',
'Age group for weekdays vs weekend': 'Grupo de edad para entre semana y fin de semana', 'Age group for the bubble chart': 'Grupo de edad para el gráfico de burbujas',
'Measure for the heatmap': 'Medida del mapa de calor', 'Colour scale': 'Escala de color',
# Two decades of change
'Two decades of change': 'Dos décadas de cambio', 'Two decades of the gender gap': 'Dos décadas de brecha de género',
'INE · Time Use Surveys 2002-2003, 2009-2010 and 2024-2025': 'INE · Encuestas de Empleo del Tiempo 2002-2003, 2009-2010 y 2024-2025',
'In 2002-2003, women spent ': 'En 2002-2003 las mujeres dedicaban ',
' more minutes a day than men on household and family care. By 2024-2025 the gap had fallen to ': ' minutos más al día que los hombres al hogar y la familia. En 2024-2025 la brecha ha bajado a ',
'. Most of the change came from women, who spend ': '. La mayor parte del cambio viene de las mujeres, que le dedican ',
' fewer minutes on it; men spend ': ' minutos menos; los hombres, ',
" more. The paid-work gap in men's favour also narrowed, from ": ' más. También se estrechó la brecha en el trabajo remunerado, a favor de los hombres, de ',
" minutes, and women's extra total work fell from ": ' minutos, y el trabajo total extra de las mujeres bajó de ',
' minutes a day.': ' minutos al día.',
'Paid work, household and free time in three surveys': 'Trabajo remunerado, hogar y tiempo libre en tres encuestas',
"Women's share of each household task": 'La parte de cada tarea del hogar que hacen las mujeres',
'Of every hour spent on a task, how many minutes are done by women, if there were as many women as men. 50% would be an equal split. Women still do most of the cooking, cleaning and laundry, but less than in 2002-2003.':
  'De cada hora dedicada a una tarea, qué parte hacen las mujeres, si hubiera tantas mujeres como hombres. El 50% sería un reparto igual. Las mujeres siguen haciendo la mayor parte de la cocina, la limpieza y la ropa, pero menos que en 2002-2003.',
'The gap by age, then and now': 'La brecha por edad, antes y ahora',
'The household gap narrowed at every age, most among 45 to 64 year olds: from ': 'La brecha en el hogar se redujo en todas las edades, sobre todo de 45 a 64 años: de ',
'Gap in:\n      ': 'Brecha en:\n      ', 'Activity for the gap by age': 'Actividad para la brecha por edad',
'Extra minutes a day of women (right of zero) or men (left).': 'Minutos más al día de las mujeres (a la derecha del cero) o de los hombres (a la izquierda).',
'Computed from the microdata of the three surveys (': 'Calculado con los microdatos de las tres encuestas (',
"): 46,774 diaries in 2002-2003, 19,295 in 2009-2010 and 34,319 in 2024-2025. All three use the same diary, in ten-minute slots, and the same activity list, and each is weighted so that every day of the week counts equally. The results match INE's published tables.":
  '): 46.774 diarios en 2002-2003, 19.295 en 2009-2010 y 34.319 en 2024-2025. Las tres usan el mismo diario, en tramos de diez minutos, y la misma lista de actividades, y cada una se pondera para que todos los días de la semana cuenten igual. Los resultados coinciden con las tablas publicadas por el INE.',
", Encuestas de Empleo del Tiempo 2002-2003, 2009-2010 and 2024-2025. Source tables, microdata extracts and the scripts that build them are in this site's repository.":
  ', Encuestas de Empleo del Tiempo 2002-2003, 2009-2010 y 2024-2025. Las tablas de origen, los extractos de microdatos y los scripts que los generan están en el repositorio de esta web.',
# Two decades: housework and childcare
'Housework and childcare': 'Tareas de casa y cuidado de hijos',
'The household gap shrank mostly in housework, from ': 'La brecha en el hogar se redujo sobre todo en las tareas de casa, de ',
' minutes a day. Childcare changed more among people living with a child under 10: men\'s time with children rose from ': ' minutos al día. En el cuidado de hijos, el cambio es mayor entre quienes viven con un niño menor de 10 años: el tiempo de los hombres pasó de ',
" minutes a day, while women's stayed around two hours (": ' minutos al día, mientras que el de las mujeres siguió en torno a dos horas (',
' and ': ' y ', ').': ').',
'People': 'Personas', 'Everyone aged 10 and over': 'Todos, de 10 y más años', 'Living with a child under 10': 'Viven con un niño menor de 10 años',
'"Living with a child under 10": people aged 16 and over in a household with at least one member under 10, whether or not the child is theirs.':
  '«Viven con un niño menor de 10 años»: personas de 16 y más años en un hogar con al menos un miembro menor de 10, sea o no su hijo.',
# Couples
'Paid and unpaid work in couples': 'Trabajo pagado y sin pagar en la pareja',
'In couples aged 25 to 64, adding up paid work and household and family care, women work slightly more than men. But only ': 'En las parejas de 25 a 64 años, sumando trabajo remunerado y hogar y familia, las mujeres trabajan algo más que los hombres. Pero solo el ',
"% of women's work is paid, against ": '% del trabajo de ellas está pagado, frente al ',
"% of men's. When both have a job (": '% del de ellos. Cuando trabajan los dos (',
'% of couples), she still does more housework and care; when only she has a job, he does ': '% de las parejas), ella sigue haciendo más tareas de casa y cuidados; cuando solo trabaja ella, él dedica ',
' minutes a day, less than she does when only he has one (': ' minutos al día, menos que ella cuando solo trabaja él (',
'Light shade: paid work · Dark shade: household and family': 'Tono claro: trabajo remunerado · Tono oscuro: hogar y familia',
"Hours a day, averaged over every day of the year. Couples of a man and a woman living together (the household's reference person and their partner), both aged 25 to 64. Has a job: worked in the reference week or was temporarily away from a job. Paid work includes commuting; household and family includes the travel it involves. From the ":
  'Horas al día, de media en todos los días del año. Parejas de un hombre y una mujer que conviven (la persona de referencia del hogar y su pareja), ambos de 25 a 64 años. Tiene empleo: trabajó la semana de referencia o estaba ausente temporalmente de su trabajo. El trabajo remunerado incluye los trayectos; hogar y familia, los desplazamientos que conlleva. Calculado con los ',
'INE 2024-2025 microdata': 'microdatos del INE 2024-2025', '; 5,392 couples.': '; 5.392 parejas.',
# Class
'The gap by education, income and occupation': 'La brecha por estudios, renta y ocupación',
'Among people aged 25 to 64, the household gap is ': 'Entre las personas de 25 a 64 años, la brecha en el hogar es de ',
' minutes a day in the poorest fifth of households and ': ' minutos al día en el 20% de hogares más pobres y de ',
" in the richest. Men spend about the same time in every group; what changes is women's time, which falls from ": ' en el 20% más rico. Los hombres dedican casi lo mismo en todos los grupos; lo que cambia es el tiempo de las mujeres, que baja de ',
' minutes. Better-off women do more paid work, and their households pay for help more often.': ' minutos. Las mujeres con más recursos tienen más trabajo remunerado, y sus hogares pagan ayuda doméstica más a menudo.',
'Compare by': 'Comparar por', 'Education': 'Estudios', 'Household income': 'Renta del hogar', 'Occupation': 'Ocupación',
'Household and family care (minutes a day)': 'Hogar y familia (minutos al día)',
'Live in a household that pays for help with housework (%)': 'Viven en un hogar que paga ayuda para las tareas domésticas (%)',
'Income: net monthly household income per consumption unit, in fifths. Occupation: only people with a job. Education: highest level completed. From the ':
  'Renta: ingresos netos mensuales del hogar por unidad de consumo, en quintiles. Ocupación: solo personas con empleo. Estudios: nivel más alto alcanzado. Calculado con los ',
'; at least 1,000 people in each group.': '; al menos 1.000 personas en cada grupo.',
"How the day changed for the same kind of people": 'Cómo ha cambiado el día de personas con el mismo perfil',
'Compared with women aged 25 to 54 in 2002-2003 who had the same jobs, education, families, age and place of residence, women today spend ':
  'Frente a las mujeres de 25 a 54 años de 2002-2003 con el mismo empleo, estudios, familia, edad y lugar de residencia, las mujeres de hoy dedican ',
' fewer minutes a day on housework, while men with the same profile spend ': ' minutos menos al día a las tareas de casa, mientras que los hombres con el mismo perfil dedican ',
' more on housework and ': ' más a las tareas de casa y ',
" more with their children. For the same profile, both do less paid work and spend more time sleeping, with friends and family and in front of a screen. Without holding the profile fixed, women's paid work rises by ":
  ' más a sus hijos. Con el mismo perfil, ambos trabajan menos de forma remunerada y pasan más tiempo durmiendo, con amigos y familia y ante una pantalla. Sin fijar el perfil, el trabajo remunerado de las mujeres sube ',
" minutes, because many more of them now have a job. Since 2009-2010 alone, women's housework fell by ":
  ' minutos, porque muchas más tienen empleo. Solo desde 2009-2010, las tareas de casa de las mujeres han bajado ',
' minutes.': ' minutos.',
'Period': 'Periodo', 'Since 2002-2003': 'Desde 2002-2003', 'Since 2009-2010': 'Desde 2009-2010',
'Comparison': 'Comparación', 'Same profile': 'Mismo perfil', 'Actual change': 'Cambio real',
"Change in minutes a day up to 2024-2025. Every minute of the day is in one activity, so each sex's changes add up to zero.":
  'Cambio en minutos al día hasta 2024-2025. Cada minuto del día está en una actividad, así que los cambios de cada sexo suman cero.',
'People aged 25 to 54, whether or not they live as a couple. Same profile: the 2024-2025 diaries are re-weighted so that, for each sex, the mix by age, job, education, living with a partner, a child under 16 at home, origin, region, municipality size and day of the week is that of the earlier survey. Origin is country of birth since 2009-2010 and nationality since 2002-2003, which only recorded nationality; against 2002-2003 municipalities are only split into provincial capitals and those over 100,000 inhabitants, and the rest. Main activity; travel is counted with its purpose. Social life includes messaging and social networks, which have their own codes only in 2024-2025. Similar to an analysis by EsadeEcPol of 2009-2010 and 2024-2025.':
  'Personas de 25 a 54 años, vivan o no en pareja. Mismo perfil: los diarios de 2024-2025 se reponderan para que, en cada sexo, la composición por edad, empleo, estudios, convivencia en pareja, hijos menores de 16 en el hogar, origen, comunidad autónoma, tamaño de municipio y día de la semana sea la de la encuesta anterior. El origen es el país de nacimiento desde 2009-2010 y la nacionalidad desde 2002-2003, que solo recogía la nacionalidad; frente a 2002-2003 los municipios solo se separan en capitales de provincia y de más de 100.000 habitantes, y el resto. Actividad principal; los trayectos cuentan con la actividad a la que se deben. La vida social incluye mensajes y redes sociales, que solo tienen código propio en 2024-2025. Similar a un análisis de EsadeEcPol de 2009-2010 y 2024-2025.',
'Who the 25 to 54 year olds are': 'Quiénes son las personas de 25 a 54 años',
'Why the actual change differs from the same-profile one: in two decades the share of women aged 25 to 54 with a job rose from ':
  'Por qué el cambio real no coincide con el de mismo perfil: en dos décadas, el porcentaje de mujeres de 25 a 54 años con empleo ha pasado del ',
'% to ': '% al ', '%, and with a university degree from ': '%, y el de universitarias, del ',
'%. Fewer people live with a partner, and many more are of foreign nationality.': '%. Menos personas viven en pareja y muchas más tienen nacionalidad extranjera.',
'% of people aged 25 to 54 in each survey. With a job: worked, or had a job, in the week before the interview.':
  '% de personas de 25 a 54 años en cada encuesta. Con empleo: trabajó, o tenía trabajo, la semana anterior a la entrevista.',
}
SKIP = {'EN', 'ES', 'Leer en castellano'}

s = EN
# Text between tags
missing = set()
def text(m):
    t = m.group(1)
    if not t.strip() or re.fullmatch(r'[\s—·†*%:,.()\-–0-9]+', t) or t in SKIP: return m.group(0)
    if t not in TR: missing.add(t); return m.group(0)
    return '>' + TR[t] + '<'
s = re.sub(r'>([^<]+)<', text, s)
def attr(m):
    v = m.group(2)
    if v in SKIP: return m.group(0)
    if v not in TR: missing.add(v); return m.group(0)
    return m.group(1) + '="' + TR[v] + '"'
s = re.sub(r'(aria-label|title|content)="([^"]+)"', attr, s)
if missing:
    print('No translation for:'); [print(' ', repr(x)) for x in sorted(missing)]; sys.exit(1)

# Spanish page specifics: language, paths one level up, language bar.
fixes = [
    ('<html lang="en">', '<html lang="es">'),
    ('<link rel="alternate" hreflang="en" href="./">\n<link rel="alternate" hreflang="es" href="es/">', '<link rel="alternate" hreflang="en" href="../">\n<link rel="alternate" hreflang="es" href="./">'),
    ('<span aria-current="true">EN</span><a class="bg-lang" href="es/" hreflang="es" lang="es" title="Leer en castellano">ES</a>',
     '<a class="bg-lang" href="../" hreflang="en" lang="en" title="Read in English">EN</a><span aria-current="true">ES</span>'),
]
for a, b in fixes:
    assert s.count(a) == 1, a
    s = s.replace(a, b)
s = re.sub(r'(href|src)="(css|js|fonts)/', r'\1="../\2/', s)
s = s.replace('<script src="../js/d3.v7.min.js"></script>', '<script>window.BG_ROOT = "../";</script>\n<script src="../js/d3.v7.min.js"></script>')
assert 'window.BG_ROOT' in s
open('es/index.html', 'w', encoding='utf-8').write(s)
print('es/index.html written')
