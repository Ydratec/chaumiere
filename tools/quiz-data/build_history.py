"""Évènements historiques : année | nom | lat,lon (vide si non localisable) | rayon km | niveau | ~ si date approximative."""
import json
EV = """
-3300|Invention de l'écriture à Uruk (Mésopotamie)|31.32,45.64|30|2|~
-2560|Construction de la grande pyramide de Khéops|29.979,31.134|0|1|~
-776|Premiers Jeux olympiques antiques|37.638,21.630|0|2|
-753|Fondation légendaire de Rome|41.890,12.492|0|1|
-490|Bataille de Marathon|38.118,23.978|0|2|
-480|Bataille des Thermopyles|38.796,22.537|0|2|
-331|Bataille de Gaugamèles (Alexandre bat Darius III)|36.36,43.25|30|2|
-221|Qin Shi Huang unifie la Chine|34.33,108.71|60|2|
-218|Hannibal franchit les Alpes|45.2,6.9|100|2|
-52|Bataille d'Alésia|47.537,4.500|0|1|
-44|Assassinat de Jules César|41.895,12.477|0|1|
79|Éruption du Vésuve, destruction de Pompéi|40.749,14.485|0|1|
476|Chute de l'Empire romain d'Occident (Ravenne)|44.418,12.204|0|2|
496|Baptême de Clovis à Reims|49.254,4.034|0|2|~
622|Hégire : Mahomet quitte La Mecque pour Médine|24.468,39.611|0|2|
732|Bataille de Poitiers (Charles Martel)|46.70,0.40|30|2|
800|Couronnement de Charlemagne empereur à Rome|41.902,12.454|0|1|
1066|Bataille d'Hastings|50.912,0.487|0|1|
1095|Appel à la première croisade à Clermont|45.778,3.087|0|2|
1099|Prise de Jérusalem par les croisés|31.778,35.235|0|2|
1206|Gengis Khan proclamé grand khan des Mongols|48.5,109.0|300|2|
1215|Signature de la Magna Carta|51.444,-0.565|0|2|
1271|Départ de Marco Polo de Venise vers la Chine|45.438,12.335|0|2|
1347|La peste noire atteint l'Europe (Messine)|38.19,15.55|0|2|
1429|Jeanne d'Arc délivre Orléans|47.903,1.909|0|1|
1453|Prise de Constantinople par les Ottomans|41.009,28.980|0|1|
1455|Impression de la Bible de Gutenberg à Mayence|49.999,8.271|0|1|~
1492|Christophe Colomb atteint l'Amérique|24.1,-74.5|0|1|
1498|Vasco de Gama atteint l'Inde|11.258,75.780|0|2|
1515|Bataille de Marignan|45.36,9.32|0|1|
1517|Luther publie ses 95 thèses|51.866,12.646|0|1|
1519|Départ de l'expédition de Magellan|36.78,-6.35|0|2|
1521|Chute de Tenochtitlan (Cortés)|19.433,-99.133|0|2|
1532|Pizarro capture l'empereur inca Atahualpa|-7.164,-78.51|0|2|
1571|Bataille de Lépante|38.25,21.1|50|2|
1572|Massacre de la Saint-Barthélemy|48.859,2.341|0|2|
1588|Défaite de l'Invincible Armada|50.4,-1.5|200|2|
1598|Édit de Nantes|47.218,-1.554|0|2|
1610|Assassinat d'Henri IV|48.860,2.345|0|2|
1620|Arrivée du Mayflower en Amérique|41.958,-70.662|0|2|
1648|Traités de Westphalie|51.962,7.626|0|2|
1682|Louis XIV installe la cour à Versailles|48.805,2.120|0|2|
1683|Siège de Vienne par les Ottomans|48.21,16.37|0|2|
1755|Tremblement de terre de Lisbonne|38.72,-9.14|0|2|
1776|Déclaration d'indépendance des États-Unis|39.949,-75.150|0|1|
1789|Prise de la Bastille|48.853,2.369|0|1|
1793|Exécution de Louis XVI|48.865,2.321|0|2|
1798|Bataille des Pyramides (campagne d'Égypte)|30.06,31.2|20|2|
1804|Sacre de Napoléon à Notre-Dame|48.853,2.350|0|1|
1805|Bataille d'Austerlitz|49.13,16.76|0|1|
1812|Napoléon entre dans Moscou en flammes|55.75,37.62|0|2|
1815|Bataille de Waterloo|50.68,4.41|0|1|
1821|Mort de Napoléon à Sainte-Hélène|-15.96,-5.70|0|2|
1848|Abolition de l'esclavage dans les colonies françaises||0|2|
1859|Darwin publie L'Origine des espèces||0|2|
1861|Début de la guerre de Sécession (Fort Sumter)|32.752,-79.875|0|2|
1865|Assassinat d'Abraham Lincoln|38.897,-77.026|0|2|
1867|Les États-Unis achètent l'Alaska à la Russie|64.0,-152.0|700|2|
1869|Ouverture du canal de Suez|30.6,32.3|80|1|
1871|Commune de Paris|48.86,2.35|0|2|
1883|Éruption du Krakatoa|-6.10,105.42|0|2|
1884|Conférence de Berlin sur le partage de l'Afrique|52.51,13.38|0|2|
1889|Inauguration de la tour Eiffel|48.858,2.294|0|1|
1895|Première projection des frères Lumière|48.871,2.331|0|2|
1896|Premiers Jeux olympiques modernes|37.968,23.741|0|1|
1903|Premier vol motorisé des frères Wright|36.019,-75.668|0|1|
1905|Loi de séparation des Églises et de l'État||0|2|
1906|Séisme de San Francisco|37.77,-122.42|0|2|
1911|Amundsen atteint le pôle Sud||0|2|
1912|Naufrage du Titanic|41.726,-49.948|0|1|
1914|Assassinat de François-Ferdinand à Sarajevo|43.858,18.428|0|1|
1916|Bataille de Verdun|49.160,5.384|30|1|
1917|Révolution d'Octobre (Petrograd)|59.940,30.314|0|1|
1918|Armistice de la Grande Guerre (Rethondes)|49.427,2.906|0|1|
1928|Découverte de la pénicilline|51.517,-0.174|0|2|
1929|Krach de Wall Street|40.706,-74.011|0|1|
1939|Invasion de la Pologne, début de la Seconde Guerre mondiale|54.407,18.669|0|1|
1940|Appel du 18 Juin (de Gaulle à Londres)|51.518,-0.143|0|1|
1941|Attaque de Pearl Harbor|21.365,-157.950|0|1|
1942|Début de la bataille de Stalingrad|48.708,44.513|0|1|
1944|Débarquement en Normandie|49.37,-0.87|50|1|
1945|Bombe atomique sur Hiroshima|34.395,132.454|0|1|
1947|Indépendance de l'Inde|28.656,77.241|0|2|
1948|Création de l'État d'Israël|32.067,34.776|0|2|
1949|Proclamation de la République populaire de Chine|39.905,116.391|0|1|
1953|Première ascension de l'Everest|27.988,86.925|0|1|
1955|Rosa Parks refuse de céder sa place|32.377,-86.309|0|2|
1957|Lancement de Spoutnik|45.92,63.34|0|2|
1957|Signature du traité de Rome (naissance de la CEE)|41.893,12.483|0|2|
1961|Construction du mur de Berlin|52.516,13.378|0|1|
1962|Indépendance de l'Algérie|36.75,3.06|0|2|
1963|Assassinat de John F. Kennedy|32.779,-96.809|0|1|
1968|Mai 68|48.849,2.343|0|2|
1969|Lancement d'Apollo 11 (premiers pas sur la Lune)|28.573,-80.649|0|1|
1975|Chute de Saïgon|10.777,106.695|0|2|
1979|Révolution iranienne|35.69,51.39|0|2|
1981|Abolition de la peine de mort en France||0|2|
1986|Catastrophe de Tchernobyl|51.389,30.099|0|1|
1989|Chute du mur de Berlin|52.516,13.378|0|1|
1990|Libération de Nelson Mandela|-33.85,18.98|20|2|
1991|Dislocation de l'URSS|55.752,37.617|0|2|
1994|Génocide des Tutsi au Rwanda|-1.95,30.06|100|2|
1997|Rétrocession de Hong Kong à la Chine|22.30,114.17|0|2|
1998|Première victoire de la France en Coupe du monde de football|48.924,2.360|0|1|
2001|Attentats du 11 septembre|40.712,-74.013|0|1|
2002|Mise en circulation des pièces et billets en euros||0|1|
2004|Tsunami dans l'océan Indien|3.316,95.854|200|2|
2007|Présentation du premier iPhone|37.784,-122.401|0|2|
2011|Catastrophe nucléaire de Fukushima|37.421,141.033|0|1|
2019|Incendie de Notre-Dame de Paris|48.853,2.350|0|1|
-1792|Hammurabi devient roi de Babylone|32.54,44.42|5|2|~
-1274|Bataille de Qadesh (Ramsès II contre les Hittites)|34.56,36.52|10|2|~
-480|Bataille de Salamine|37.95,23.55|10|2|
-399|Mort de Socrate à Athènes|37.98,23.73|5|2|
-323|Mort d'Alexandre le Grand à Babylone|32.54,44.42|5|2|
-216|Bataille de Cannes (Hannibal bat les Romains)|41.30,16.15|10|2|
-146|Destruction de Carthage par Rome|36.85,10.32|5|2|
-31|Bataille d'Actium|38.93,20.73|10|2|
64|Grand incendie de Rome sous Néron|41.89,12.49|3|1|
122|Début de la construction du mur d'Hadrien|55.0,-2.3|60|2|
313|Édit de Milan (Constantin)|45.46,9.19|5|2|
330|Inauguration de Constantinople|41.01,28.98|5|2|
410|Sac de Rome par les Wisigoths d'Alaric|41.89,12.49|3|2|
537|Consécration de Sainte-Sophie à Constantinople|41.009,28.980|0|2|
711|Les troupes omeyyades débarquent à Gibraltar|36.14,-5.35|15|2|
793|Raid viking sur Lindisfarne|55.68,-1.80|3|2|
843|Traité de Verdun, partage de l'Empire carolingien|49.16,5.38|3|2|
910|Fondation de l'abbaye de Cluny|46.434,4.659|0|2|
987|Hugues Capet est élu roi des Francs|49.21,2.59|20|1|
1163|Début du chantier de Notre-Dame de Paris|48.853,2.350|0|1|~
1187|Saladin reprend Jérusalem|31.778,35.235|0|2|
1204|Sac de Constantinople par les croisés|41.01,28.98|5|2|
1214|Bataille de Bouvines|50.58,3.19|3|2|
1244|Chute du château cathare de Montségur|42.876,1.833|0|2|
1309|Les papes s'installent à Avignon|43.951,4.807|3|2|
1346|Bataille de Crécy|50.26,1.90|5|2|
1356|Bataille de Poitiers (Jean le Bon capturé)|46.53,0.41|10|2|
1415|Bataille d'Azincourt|50.463,2.142|3|1|
1420|Début du chantier de la coupole de Florence (Brunelleschi)|43.773,11.256|0|2|
1431|Jeanne d'Arc est brûlée à Rouen|49.443,1.089|0|1|
1469|Laurent de Médicis prend le pouvoir à Florence|43.77,11.25|3|2|
1488|Bartolomeu Dias double le cap de Bonne-Espérance|-34.36,18.47|20|2|
1492|Chute de Grenade, fin de la Reconquista|37.176,-3.590|5|2|
1494|Traité de Tordesillas|41.50,-5.00|3|2|
1519|Mort de Léonard de Vinci à Amboise|47.41,0.99|3|2|
1519|Début du chantier du château de Chambord|47.616,1.517|0|2|
1525|Défaite de François Ier à Pavie|45.19,9.16|5|2|
1534|Jacques Cartier plante une croix à Gaspé|48.83,-64.48|10|2|
1539|Ordonnance de Villers-Cotterêts|49.253,3.09|0|1|
1543|Copernic publie sa théorie héliocentrique||0|1|
1608|Samuel de Champlain fonde Québec|46.81,-71.21|3|1|
1627|Début du siège de La Rochelle|46.16,-1.15|5|2|
1633|Procès de Galilée à Rome|41.90,12.48|3|1|
1642|Fondation de Montréal|45.50,-73.55|5|2|
1661|Début du règne personnel de Louis XIV||0|2|
1666|Grand incendie de Londres|51.51,-0.09|3|1|
1685|Révocation de l'édit de Nantes|48.40,2.70|5|1|
1687|Newton publie ses Principia||0|2|
1703|Fondation de Saint-Pétersbourg|59.94,30.31|5|2|
1715|Mort de Louis XIV à Versailles|48.805,2.120|0|1|
1720|La peste frappe Marseille|43.30,5.37|5|2|
1751|Parution du premier tome de l'Encyclopédie||0|2|
1759|Prise de Québec par les Britanniques|46.80,-71.22|3|2|
1769|Naissance de Napoléon à Ajaccio|41.92,8.74|3|1|
1770|James Cook atteint Botany Bay|-34.00,151.22|10|2|
1773|Boston Tea Party|42.35,-71.05|2|2|
1783|Premier vol habité en montgolfière, à Paris|48.86,2.27|5|1|
1786|Première ascension du mont Blanc|45.833,6.865|0|1|
1791|Fuite de Louis XVI, arrêté à Varennes|49.227,5.034|0|1|
1792|Bataille de Valmy|49.08,4.77|3|1|
1794|Chute de Robespierre||0|1|
1799|Découverte de la pierre de Rosette|31.40,30.42|10|2|
1803|La France vend la Louisiane aux États-Unis||0|1|
1804|Indépendance d'Haïti|19.45,-72.68|20|2|
1805|Bataille de Trafalgar|36.18,-6.03|30|1|
1815|Éruption du Tambora|-8.25,118.0|5|2|
1822|Champollion déchiffre les hiéroglyphes||0|1|
1826|Première photographie conservée, par Nicéphore Niépce|46.73,4.86|10|2|~
1830|Prise d'Alger par les Français|36.78,3.06|5|2|
1830|Trois Glorieuses à Paris|48.857,2.352|3|1|
1837|Mort de Pouchkine en duel à Saint-Pétersbourg|59.94,30.31|5|2|
1840|Retour des cendres de Napoléon aux Invalides|48.855,2.312|0|2|
1851|Coup d'État de Louis-Napoléon Bonaparte||0|2|
1851|Première Exposition universelle, à Londres|51.503,-0.170|2|2|
1859|Bataille de Solférino|45.37,10.57|5|2|
1863|Bataille de Gettysburg|39.81,-77.23|5|1|
1863|Fondation de la Croix-Rouge à Genève|46.20,6.15|3|2|
1870|Défaite de Napoléon III à Sedan|49.70,4.94|5|1|
1872|Création du parc national de Yellowstone|44.6,-110.5|50|2|
1876|Alexander Graham Bell brevette le téléphone||0|1|
1882|Mort de Garibaldi à Caprera|41.21,9.46|5|2|
1885|Pasteur vaccine Joseph Meister contre la rage||0|1|
1886|Inauguration de la statue de la Liberté|40.689,-74.045|0|1|
1888|Jack l'Éventreur terrorise Whitechapel|51.517,-0.06|3|2|
1898|« J'accuse… ! » de Zola, dans l'affaire Dreyfus||0|1|
1898|Marie et Pierre Curie découvrent le radium|48.84,2.35|3|1|
1900|Première ligne du métro parisien|48.86,2.34|5|1|
1902|Éruption de la montagne Pelée, en Martinique|14.81,-61.17|5|2|
1903|Premier Tour de France cycliste||0|1|
1909|Louis Blériot traverse la Manche|51.13,1.33|15|1|
1911|Hiram Bingham révèle le Machu Picchu au monde|-13.163,-72.545|0|2|
1911|Vol de la Joconde au Louvre|48.861,2.336|0|2|
1914|Bataille de la Marne|48.95,3.4|40|1|
1915|Débarquement des Dardanelles (Gallipoli)|40.24,26.28|20|2|
1919|Signature du traité de Versailles|48.805,2.120|0|1|
1922|Découverte du tombeau de Toutânkhamon|25.740,32.601|0|1|
1922|Naissance officielle de l'URSS||0|2|
1923|Proclamation de la République de Turquie|39.93,32.86|5|2|
1927|Lindbergh traverse l'Atlantique et se pose au Bourget|48.96,2.44|3|1|
1930|Première Coupe du monde de football, à Montevideo|-34.89,-56.15|5|1|
1931|Inauguration de l'Empire State Building|40.748,-73.986|0|2|
1936|Victoire du Front populaire||0|1|
1936|Début de la guerre d'Espagne||0|1|
1937|Bombardement de Guernica|43.31,-2.68|2|1|
1937|Incendie du dirigeable Hindenburg|40.03,-74.33|5|2|
1940|Découverte de la grotte de Lascaux|45.05,1.17|2|1|
1942|Rafle du Vél' d'Hiv à Paris|48.853,2.289|2|2|
1944|Massacre d'Oradour-sur-Glane|45.93,1.04|2|2|
1944|Les Françaises obtiennent le droit de vote||0|1|
1945|Conférence de Yalta|44.47,34.14|5|1|
1945|Ouverture du procès de Nuremberg|49.454,11.048|0|1|
1948|Début du blocus de Berlin|52.52,13.40|10|2|
1950|Début de la guerre de Corée||0|1|
1954|Bataille de Diên Biên Phu|21.39,103.02|5|1|
1954|Première ascension du K2|35.881,76.514|0|2|
1956|Nationalisation du canal de Suez|30.45,32.35|60|2|
1958|Début de la Ve République||0|1|
1959|Fidel Castro prend le pouvoir à Cuba|23.13,-82.38|20|1|
1961|Youri Gagarine, premier homme dans l'espace|45.92,63.34|10|1|
1962|Crise des missiles de Cuba|22.7,-83.3|150|1|
1965|Inauguration du tunnel du Mont-Blanc|45.85,6.91|6|2|
1967|Première greffe du cœur, au Cap|-33.94,18.46|5|2|
1967|Guerre des Six Jours||0|2|
1969|Premier vol du Concorde, à Toulouse|43.63,1.36|5|2|
1969|Festival de Woodstock|41.70,-74.88|10|1|
1973|Coup d'État de Pinochet à Santiago|-33.44,-70.65|3|1|
1974|Révolution des Œillets à Lisbonne|38.71,-9.14|3|1|
1974|Découverte du fossile Lucy|11.13,40.58|15|2|
1975|Loi Veil sur l'IVG||0|1|
1976|Fondation d'Apple par Jobs et Wozniak|37.34,-122.07|15|1|
1980|Éruption du mont Saint Helens|46.19,-122.19|5|2|
1981|Mise en service du premier TGV, entre Paris et Lyon||0|1|
1982|Guerre des Malouines|-51.7,-59.0|120|1|
1985|Découverte de l'épave du Titanic|41.73,-49.95|20|2|
1986|Explosion de la navette Challenger|28.61,-80.60|20|1|
1989|Répression de la place Tian'anmen|39.903,116.392|0|1|
1992|Jeux olympiques d'hiver d'Albertville|45.68,6.39|10|2|
1992|Signature du traité de Maastricht|50.85,5.69|3|1|
1994|Inauguration du tunnel sous la Manche|51.01,1.50|25|1|
1997|Mort de Lady Diana à Paris|48.864,2.301|0|1|
1997|Deep Blue bat Garry Kasparov||0|2|
1999|Deux tempêtes ravagent la France||0|2|
2000|Accident du Concorde à Gonesse|48.985,2.472|0|2|
2003|Canicule meurtrière en France||0|1|
2004|Mise en service du viaduc de Millau|44.08,3.02|2|1|
2005|L'ouragan Katrina dévaste La Nouvelle-Orléans|29.95,-90.07|15|1|
2008|Faillite de la banque Lehman Brothers|40.76,-73.98|2|1|
2010|Séisme en Haïti|18.54,-72.34|30|1|
2010|Éruption de l'Eyjafjallajökull|63.63,-19.62|10|2|
2012|Découverte du boson de Higgs au CERN|46.234,6.055|3|1|
2014|La sonde Rosetta largue Philae sur une comète||0|2|
2015|Accord de Paris sur le climat (Le Bourget)|48.95,2.43|5|1|
2016|Les Britanniques votent le Brexit||0|1|
2018|La France championne du monde à Moscou|55.716,37.554|0|1|
2021|Lancement du télescope James-Webb depuis Kourou|5.24,-52.77|15|2|
2024|Jeux olympiques de Paris|48.86,2.35|10|1|
2024|Réouverture de Notre-Dame de Paris|48.853,2.350|0|1|
"""
out = []
for line in EV.strip().splitlines():
    y, n, ll, r, l, ap = line.split('|')
    lat = lon = None
    if ll: lat, lon = map(float, ll.split(','))
    out.append({'y': int(y), 'n': n, 'lat': lat, 'lon': lon, 'r': float(r), 'l': int(l), 'ap': ap == '~'})
out.sort(key=lambda e: e['y'])
assert len({e['n'] for e in out}) == len(out), 'évènement en double'
json.dump(out, open('history.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'évènements,', sum(e['lat'] is not None for e in out), 'localisés,', sum(e['l'] == 1 for e in out), 'niveau classique')
