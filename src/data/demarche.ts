/**
 * Démarche de chaque projet : les étapes, puis les difficultés et leurs solutions.
 * Règle : ne rien écrire qui ne soit vérifiable dans le dépôt, le rapport ou l'étude de cas.
 * La première difficulté de la liste est celle affichée sur l'accueil (`court`).
 */
import type { L } from '../i18n';

export interface Difficulte {
  titre: L;
  probleme: L;
  solution: L;
  effet: L;
  ancre?: string; // section de l'étude qui donne le détail
}
export interface Demarche {
  court: { probleme: L; solution: L };
  /** Limite principale, affichée à la fin de la version courte. */
  limite: L;
  etapes: { nom: L; texte: L }[];
  difficultes: Difficulte[];
}

export const demarches: Record<string, Demarche> = {
  cmapss: {
    limite: { fr: 'les données sont simulées, avec une seule condition de vol et un seul mode de panne. Avec 100 moteurs de test, le rappel reste incertain : entre 0,67 et 0,96.', en: 'the data is simulated, with a single flight condition and a single failure mode. With 100 test engines, recall remains uncertain: between 0.67 and 0.96.' },
    court: {
      probleme: { fr: 'deux vols voisins d’un même moteur se ressemblent, ce qui fausse la validation.', en: 'two neighbouring flights of the same engine look alike, which distorts validation.' },
      solution: { fr: 'garder tous les vols d’un moteur du même côté du découpage.', en: 'keep all flights of an engine on the same side of the split.' },
    },
    etapes: [
      { nom: { fr: 'Contrôler les données', en: 'Check the data' }, texte: { fr: 'Valeurs manquantes, doublons, continuité des cycles, puis étiquette « panne dans 30 cycles ou moins ».', en: 'Missing values, duplicates, continuity of the cycles, then the label “failure within 30 cycles or fewer”.' } },
      { nom: { fr: 'Choisir les capteurs', en: 'Choose the sensors' }, texte: { fr: '14 capteurs sur 21 sont conservés. Les 7 autres sont constants à plus de 95 %.', en: '14 of the 21 sensors are kept. The other 7 are constant more than 95% of the time.' } },
      { nom: { fr: 'Comparer sept modèles', en: 'Compare seven models' }, texte: { fr: 'Validation croisée à 5 plis, puis recherche des hyperparamètres. Cinq modèles sont à moins de 0,005 de la meilleure précision moyenne (0,955) : selon la règle fixée à l’avance, nous gardons le plus simple, la régression logistique.', en: 'Five-fold cross-validation, then hyperparameter search. Five models are within 0.005 of the best average precision (0.955): following the rule set in advance, we keep the simplest one, logistic regression.' } },
      { nom: { fr: 'Régler l’alarme', en: 'Set the alarm' }, texte: { fr: 'Le seuil, 0,592, est choisi sur les moteurs d’entraînement uniquement.', en: 'The threshold, 0.592, is chosen on the training engines only.' } },
      { nom: { fr: 'Tester une seule fois', en: 'Test only once' }, texte: { fr: 'Évaluation finale sur le dernier vol enregistré de 100 moteurs jamais vus.', en: 'Final evaluation on the last recorded flight of 100 unseen engines.' } },
    ],
    difficultes: [
      {
        titre: { fr: 'Une validation trop facile', en: 'Validation that was too easy' },
        probleme: { fr: 'Avec un découpage au hasard, 97 % des lignes de validation ont un vol voisin du même moteur dans l’entraînement. Le modèle est alors évalué sur des moteurs qu’il connaît déjà.', en: 'With a random split, 97% of the validation rows have a neighbouring flight of the same engine in the training set. The model is then evaluated on engines it already knows.' },
        solution: { fr: 'Nous avons groupé la validation croisée par moteur (GroupKFold) : tous les vols d’un moteur restent dans le même pli. La normalisation est aussi calculée à l’intérieur de chaque pli.', en: 'We grouped the cross-validation by engine (GroupKFold): all flights of an engine stay in the same fold. Standardisation is also computed inside each fold.' },
        effet: { fr: 'Aucun moteur commun entre entraînement et validation. Les scores obtenus se retrouvent dans les intervalles du test final.', en: 'No engine is shared between training and validation. The resulting scores fall inside the intervals of the final test.' },
      },
      {
        titre: { fr: 'Des valeurs extrêmes à ne pas supprimer', en: 'Extreme values that should not be removed' },
        probleme: { fr: 'La règle habituelle de l’écart interquartile signale 2 431 lignes, soit 11,8 % des données. Le réflexe serait de les retirer.', en: 'The usual interquartile-range rule flags 2,431 rows, or 11.8% of the data. The reflex would be to remove them.' },
        solution: { fr: 'Nous avons regardé où elles se trouvent dans la vie du moteur. Pour les capteurs Ps30 et phi, toutes apparaissent dans les 30 derniers cycles : c’est l’usure elle-même. Nous les avons gardées.', en: 'We looked at where they occur in the life of the engine. For the Ps30 and phi sensors, all of them appear in the last 30 cycles: they are the wear itself. We kept them.' },
        effet: { fr: 'Le modèle conserve le signal qui annonce la panne, au lieu de le perdre au nettoyage.', en: 'The model keeps the signal that announces the failure, instead of losing it during cleaning.' },
      },
      {
        titre: { fr: 'Une exactitude trompeuse', en: 'Misleading accuracy' },
        probleme: { fr: 'Seules 15 % des lignes précèdent une panne. Un modèle qui répond toujours « sain » atteint 85 % d’exactitude sans rien détecter.', en: 'Only 15% of the rows precede a failure. A model that always answers “healthy” reaches 85% accuracy without detecting anything.' },
        solution: { fr: 'Nous avons comparé les modèles avec la précision moyenne, puis choisi le seuil qui maximise le F2, car manquer une panne coûte plus cher qu’une fausse alarme.', en: 'We compared the models with average precision, then chose the threshold that maximises F2, because missing a failure costs more than a false alarm.' },
        effet: { fr: 'Le seuil traduit un choix assumé entre pannes manquées et fausses alarmes, et non la valeur par défaut de 0,5.', en: 'The threshold reflects a deliberate choice between missed failures and false alarms, not the default value of 0.5.' },
        ancre: 'resultats',
      },
    ],
  },

  brain: {
    limite: { fr: 'toutes les IRM proviennent du même jeu de données et le projet n’a fait l’objet d’aucune validation clinique. C’est un projet d’apprentissage, pas un outil de diagnostic.', en: 'all the scans come from the same dataset and the project has not been clinically validated. It is a learning project, not a diagnostic tool.' },
    court: {
      probleme: { fr: '114 paires d’IRM identiques se cachaient dans les données, dont certaines à la fois dans l’entraînement et le test.', en: '114 pairs of identical scans were hidden in the data, some of them in both training and test.' },
      solution: { fr: 'comparer les images deux à deux et retirer les doublons du test.', en: 'compare the scans pair by pair and remove the duplicates from the test set.' },
    },
    etapes: [
      { nom: { fr: 'Préparer les IRM', en: 'Prepare the scans' }, texte: { fr: 'Recadrage, retrait des coupes sans cerveau, normalisation patient par patient.', en: 'Cropping, removal of slices without brain, patient-by-patient normalisation.' } },
      { nom: { fr: 'Répartir par patient', en: 'Split by patient' }, texte: { fr: 'Et non par coupe, car deux coupes voisines d’un même cerveau se ressemblent.', en: 'Not by slice, because two neighbouring slices of the same brain look alike.' } },
      { nom: { fr: 'Sélectionner les coupes', en: 'Select the slices' }, texte: { fr: 'Sept modèles classiques comparés à un réseau ResNet-18.', en: 'Seven classical models compared with a ResNet-18 network.' } },
      { nom: { fr: 'Délimiter la tumeur', en: 'Outline the tumour' }, texte: { fr: 'Un U-Net classe chaque pixel des coupes retenues.', en: 'A U-Net classifies every pixel of the selected slices.' } },
      { nom: { fr: 'Analyser les erreurs', en: 'Analyse the errors' }, texte: { fr: 'Pire cas, rôle de chaque séquence, incertitude du modèle.', en: 'Worst case, role of each sequence, model uncertainty.' } },
    ],
    difficultes: [
      {
        titre: { fr: 'Des patients en double', en: 'Duplicate patients' },
        probleme: { fr: 'J’avais supposé que chaque fichier correspondait à un patient différent. Or, 26 des 72 patients de test avaient un double dans l’entraînement ou la validation.', en: 'I had assumed that each file was a different patient. In fact, 26 of the 72 test patients had a duplicate in training or validation.' },
        solution: { fr: 'J’ai comparé les 484 IRM deux à deux, puis retiré du test ces 26 patients et 6 copies internes.', en: 'I compared the 484 scans pair by pair, then removed these 26 patients and 6 internal copies from the test set.' },
        effet: { fr: 'Sur la partie rehaussée, le Dice passe de 0,75 à 0,68. Le score est plus bas, mais il mesure enfin la capacité à traiter un nouveau patient.', en: 'On the enhancing part, Dice goes from 0.75 to 0.68. The score is lower, but it finally measures the ability to handle a new patient.' },
        ancre: 'donnees',
      },
      {
        titre: { fr: 'Une tumeur très minoritaire', en: 'A tumour that is a small minority' },
        probleme: { fr: '93 % des pixels du cerveau sont sains : un modèle peut avoir presque toujours raison sans trouver la tumeur.', en: '93% of brain pixels are healthy: a model can be right almost all the time without finding the tumour.' },
        solution: { fr: 'J’ai entraîné le U-Net avec une fonction de perte qui combine le Dice et l’entropie croisée, et je l’évalue région par région avec le Dice.', en: 'I trained the U-Net with a loss function that combines Dice and cross-entropy, and I evaluate it region by region with Dice.' },
        effet: { fr: 'Les faiblesses deviennent visibles : la partie rehaussée est nettement moins bien délimitée que la lésion entière.', en: 'The weaknesses become visible: the enhancing part is outlined much less accurately than the whole lesion.' },
        ancre: 'evaluation',
      },
      {
        titre: { fr: 'Un réseau qui apprend par cœur', en: 'A network that memorises' },
        probleme: { fr: 'L’erreur du ResNet-18 continue de baisser sur l’entraînement alors qu’elle remonte sur la validation.', en: 'The ResNet-18 error keeps falling on the training set while it rises on the validation set.' },
        solution: { fr: 'Je suis les deux courbes à chaque époque et je conserve l’époque 7, qui obtient la meilleure AUC de validation.', en: 'I track both curves at every epoch and keep epoch 7, which has the best validation AUC.' },
        effet: { fr: 'Le modèle retenu est choisi sur des patients qui n’ont pas servi à l’ajuster, sans regarder le test.', en: 'The model is selected on patients that were not used to fit it, without looking at the test set.' },
        ancre: 'approche',
      },
    ],
  },

  pathfinding: {
    limite: { fr: 'en voiture, l’estimation est trop prudente et A* perd son avantage en temps de calcul. Certains clics ne mènent aussi à aucun trajet.', en: 'by car, the estimate is too cautious and A* loses its advantage in computing time. Some clicks also lead to no route.' },
    court: {
      probleme: { fr: 'en voiture, le coût est un temps, alors qu’A* estime une distance.', en: 'by car, the cost is a time, whereas A* estimates a distance.' },
      solution: { fr: 'diviser la distance par la vitesse maximale du réseau, pour ne jamais surestimer.', en: 'divide the distance by the network’s maximum speed, so as never to overestimate.' },
    },
    etapes: [
      { nom: { fr: 'Commencer sur une grille', en: 'Start on a grid' }, texte: { fr: 'Deux scripts simples, A* et glouton, sur des cases à quatre voisines.', en: 'Two simple scripts, A* and greedy, on cells with four neighbours.' } },
      { nom: { fr: 'Passer aux vraies rues', en: 'Move to real streets' }, texte: { fr: 'Trois réseaux OpenStreetMap convertis en listes d’adjacence.', en: 'Three OpenStreetMap networks converted into adjacency lists.' } },
      { nom: { fr: 'Écrire quatre algorithmes', en: 'Write four algorithms' }, texte: { fr: 'Même structure pour tous, afin de ne comparer que l’ordre d’exploration.', en: 'The same structure for all, so that only the exploration order is compared.' } },
      { nom: { fr: 'Rendre visible', en: 'Make it visible' }, texte: { fr: 'Une application rejoue l’exploration nœud par nœud sur la carte.', en: 'An app replays the search node by node on the map.' } },
      { nom: { fr: 'Mesurer', en: 'Measure' }, texte: { fr: '60 trajets tirés au hasard par réseau, avec une graine fixe.', en: '60 random trips per network, with a fixed seed.' } },
    ],
    difficultes: [
      {
        titre: { fr: 'Garder A* optimal en voiture', en: 'Keeping A* optimal by car' },
        probleme: { fr: 'A* ne garantit le meilleur chemin que si son estimation ne dépasse jamais le coût réel. En voiture, ce coût est un temps de trajet, pas une distance.', en: 'A* only guarantees the best path if its estimate never exceeds the real cost. By car, that cost is a travel time, not a distance.' },
        solution: { fr: 'L’estimation divise la distance à vol d’oiseau par la vitesse maximale du réseau, 70 km/h. Elle reste ainsi inférieure au temps réel.', en: 'The estimate divides the straight-line distance by the network’s maximum speed, 70 km/h. It therefore stays below the real time.' },
        effet: { fr: 'A* trouve le chemin optimal sur les 60 trajets. En contrepartie, cette estimation prudente ne divise l’exploration que par 2, et A* perd son avantage en temps de calcul.', en: 'A* finds the optimal path on all 60 trips. In return, this cautious estimate only halves the search, and A* loses its advantage in computing time.' },
        ancre: 'mesures',
      },
      {
        titre: { fr: 'Des nœuds traités plusieurs fois', en: 'Nodes processed several times' },
        probleme: { fr: 'Dans ma première version sur grille, un nœud n’était pas fermé dès sa sortie de la file. Il pouvait donc être développé plusieurs fois.', en: 'In my first grid version, a node was not closed as soon as it left the queue. It could therefore be expanded several times.' },
        solution: { fr: 'La version Paris ferme chaque nœud dès sa sortie et ignore les entrées de la file devenues obsolètes.', en: 'The Paris version closes each node as soon as it leaves the queue and ignores outdated queue entries.' },
        effet: { fr: 'Chaque intersection n’est traitée qu’une fois, et le nombre de nœuds explorés peut être comparé d’un algorithme à l’autre.', en: 'Each intersection is processed only once, and the number of explored nodes can be compared between algorithms.' },
        ancre: 'algorithmes',
      },
      {
        titre: { fr: 'Des clics qui ne mènent nulle part', en: 'Clicks that lead nowhere' },
        probleme: { fr: 'En voiture, certains points cliqués sont recalés sur une intersection sans accès. Aucun algorithme ne trouve alors de chemin.', en: 'By car, some clicked points snap to an intersection with no access. No algorithm then finds a path.' },
        solution: { fr: 'J’ai cherché la cause dans le graphe : 184 intersections sur 9 417 sont isolées du reste du réseau. Il faut ne recaler les clics que sur la partie entièrement reliée.', en: 'I looked for the cause in the graph: 184 of the 9,417 intersections are cut off from the rest of the network. Clicks should only snap to the fully connected part.' },
        effet: { fr: 'La cause est connue et reproductible dans l’application. La correction n’est pas encore appliquée.', en: 'The cause is known and can be reproduced in the app. The fix has not been applied yet.' },
        ancre: 'limite',
      },
    ],
  },

  anfr: {
    limite: { fr: 'le registre donne le nom des propriétaires, pas celui de leur maison mère. J’ai rattaché à la main les principales filiales (TOTEM, Hivory, On Tower) ; l’indice par département, lui, reste calculé par propriétaire.', en: 'the register gives owners’ names, not their parent companies. I linked the main subsidiaries by hand (TOTEM, Hivory, On Tower); the index per département is still computed per owner.' },
    court: {
      probleme: { fr: 'un même pylône apparaît sur de nombreuses lignes du registre, une par émetteur.', en: 'the same mast appears on many rows of the register, one per transmitter.' },
      solution: { fr: 'ramener 2,46 millions d’émetteurs à une ligne par support physique.', en: 'reduce 2.46 million transmitters to one row per physical site.' },
    },
    etapes: [
      { nom: { fr: 'Poser la question', en: 'Set the question' }, texte: { fr: 'Qui contrôle les antennes, et pour quel décideur ?', en: 'Who controls the masts, and for which decision-maker?' } },
      { nom: { fr: 'Collecter', en: 'Collect' }, texte: { fr: 'Neuf exports annuels récupérés par l’API de data.gouv.fr.', en: 'Nine yearly exports retrieved through the data.gouv.fr API.' } },
      { nom: { fr: 'Nettoyer et joindre', en: 'Clean and join' }, texte: { fr: 'Six tables reliées, avec un journal des contrôles qualité.', en: 'Six linked tables, with a log of the quality checks.' } },
      { nom: { fr: 'Définir les indicateurs', en: 'Define the indicators' }, texte: { fr: 'Sept indicateurs et un indice par département.', en: 'Seven indicators and one index per département.' } },
      { nom: { fr: 'Raconter et recommander', en: 'Tell and recommend' }, texte: { fr: 'Sept pages, du problème aux actions proposées.', en: 'Seven pages, from the problem to the proposed actions.' } },
    ],
    difficultes: [
      {
        titre: { fr: 'Choisir ce que l’on compte', en: 'Choosing what to count' },
        probleme: { fr: 'Le registre décrit des émetteurs, des stations et des supports dans des tables séparées. Compter les lignes d’émetteurs donnerait plus de poids aux sites les plus équipés.', en: 'The register describes transmitters, stations and sites in separate tables. Counting transmitter rows would give more weight to the best-equipped sites.' },
        solution: { fr: 'J’ai pris le support physique comme unité, puis rattaché à chacun son propriétaire, ses opérateurs et ses technologies.', en: 'I took the physical site as the unit, then attached to each one its owner, operators and technologies.' },
        effet: { fr: '2 464 000 émetteurs deviennent 73 234 supports. Une part de marché correspond enfin à une part de pylônes.', en: '2,464,000 transmitters become 73,234 sites. A market share finally corresponds to a share of masts.' },
        ancre: 'donnees',
      },
      {
        titre: { fr: 'De faux gros propriétaires', en: 'False large owners' },
        probleme: { fr: 'Des libellés comme « copropriété » ou « commune » regroupent des milliers de propriétaires différents. Pris tels quels, ils créent une concentration qui n’existe pas.', en: 'Labels such as “co-ownership” or “municipality” group thousands of different owners. Taken as they are, they create a concentration that does not exist.' },
        solution: { fr: 'J’ai normalisé les noms des propriétaires et compté pour zéro les libellés génériques dans le calcul de concentration (HHI).', en: 'I normalised the owner names and counted generic labels as zero in the concentration calculation (HHI).' },
        effet: { fr: 'Les libellés génériques ne créent plus de faux gros propriétaire. L’indicateur montre un marché national fragmenté, mais une dépendance locale.', en: 'Generic labels no longer create a false large owner. The indicator shows a fragmented national market, but local dependency.' },
        ancre: 'indicateurs',
      },
      {
        titre: { fr: 'Changer de nom n’est pas changer de main', en: 'A new name is not a new owner' },
        probleme: { fr: 'En 2022, les pylônes d’Orange passent au nom de TOTEM dans le registre. Mais TOTEM appartient à 100 % à Orange : une partie de la bascule vers les TowerCos n’est qu’un changement de nom.', en: 'In 2022, Orange’s masts move to the name TOTEM in the register. But TOTEM is wholly owned by Orange: part of the shift to TowerCos is only a change of name.' },
        solution: { fr: 'J’ai ajouté une deuxième lecture, par groupe, qui compte les filiales avec leur maison mère.', en: 'I added a second reading, by group, which counts subsidiaries with their parent company.' },
        effet: { fr: 'La part des TowerCos atteint 35 % en 2026, et non 50 %. Le premier propriétaire devient Cellnex.', en: 'The TowerCos’ share reaches 35% in 2026, not 50%. The largest owner becomes Cellnex.' },
        ancre: 'resultats',
      },
    ],
  },

  consommation: {
    limite: { fr: 'LightGBM n’est pas clairement meilleur que RTE. Ses erreurs sont plus fortes en hiver, et RTE fait mieux en validation croisée.', en: 'LightGBM is not clearly better than RTE. Its errors are larger in winter, and RTE does better in cross-validation.' },
    court: {
      probleme: { fr: 'ma première version utilisait des données inconnues au moment de prévoir.', en: 'my first version used data that is not known when the forecast is made.' },
      solution: { fr: 'arrêter la consommation à la veille 10 h, avec un test qui le vérifie.', en: 'stop the demand data at 10 am the day before, with a test that checks it.' },
    },
    etapes: [
      { nom: { fr: 'Assembler les données', en: 'Assemble the data' }, texte: { fr: 'RTE éCO2mix, Open-Meteo et calendriers, uniquement des données ouvertes.', en: 'RTE éCO2mix, Open-Meteo and calendars, open data only.' } },
      { nom: { fr: 'Fixer l’heure de prévision', en: 'Set the forecast time' }, texte: { fr: 'La veille à 10 h : la consommation utilisée s’arrête là.', en: '10 am the day before: the demand data stops there.' } },
      { nom: { fr: 'Comparer les modèles', en: 'Compare the models' }, texte: { fr: 'Six modèles et des méthodes simples, sur quatre périodes de validation.', en: 'Six models and simple methods, over four validation periods.' } },
      { nom: { fr: 'Mesurer chaque apport', en: 'Measure each contribution' }, texte: { fr: 'Météo, jours fériés, vacances : une information ajoutée à la fois.', en: 'Weather, public holidays, school holidays: one piece of information at a time.' } },
      { nom: { fr: 'Tester face à RTE', en: 'Test against RTE' }, texte: { fr: 'Une année mise de côté, comparée à la prévision officielle.', en: 'A year set aside, compared with the official forecast.' } },
    ],
    difficultes: [
      {
        titre: { fr: 'Une fuite de données', en: 'A data leak' },
        probleme: { fr: 'La première version utilisait la consommation de la veille à la même heure et la météo observée. Le matin de la veille, une partie de ces valeurs n’existe pas encore.', en: 'The first version used the previous day’s consumption at the same hour and the observed weather. On the morning before, some of these values do not exist yet.' },
        solution: { fr: 'J’ai fixé l’heure de prévision à la veille 10 h et refait les variables. Un test les calcule avec la série complète, puis avec la série coupée à 10 h : les résultats doivent être identiques.', en: 'I set the forecast time to 10 am the day before and rebuilt the features. A test computes them with the full series, then with the series cut at 10 am: the results must be identical.' },
        effet: { fr: 'Le modèle n’utilise plus de consommation inconnue à 10 h, et le test se relance à chaque envoi de code.', en: 'The model no longer uses demand unknown at 10 am, and the test runs again every time code is pushed.' },
        ancre: 'tests',
      },
      {
        titre: { fr: 'Une comparaison injuste avec RTE', en: 'An unfair comparison with RTE' },
        probleme: { fr: 'Depuis 2023, la prévision de RTE est en moyenne 1,1 GW sous la consommation consolidée, sans doute à cause d’une différence de périmètre. La comparer telle quelle avantagerait mon modèle.', en: 'Since 2023, RTE’s forecast has been on average 1.1 GW below consolidated consumption, probably because of a difference in scope. Comparing it as is would favour my model.' },
        solution: { fr: 'J’ai corrigé la prévision de RTE de son écart moyen sur les 365 jours précédents, sans utiliser de données futures.', en: 'I corrected RTE’s forecast by its mean error over the previous 365 days, without using future data.' },
        effet: { fr: 'L’erreur de RTE passe de 1 461 à 1 109 MW. L’avance de mon modèle est plus faible, mais la comparaison est honnête.', en: 'RTE’s error goes from 1,461 to 1,109 MW. My model’s lead is smaller, but the comparison is fair.' },
        ancre: 'resultats',
      },
      {
        titre: { fr: 'Une météo publiée trop tard', en: 'Weather data published too late' },
        probleme: { fr: 'L’archive météo donne, pour chaque heure, la prévision faite 24 heures plus tôt. Pour le soir, elle est donc postérieure à la limite de 10 h.', en: 'The weather archive gives, for each hour, the forecast made 24 hours earlier. For the evening, it therefore comes after the 10 am limit.' },
        solution: { fr: 'J’ai pris la prévision faite 48 heures avant, puis refait les 40 essais de réglage. Un test vérifie que la météo est toujours connue à 10 h.', en: 'I switched to the forecast made 48 hours before, then ran the 40 tuning trials again. A test checks that the weather is always known at 10 am.' },
        effet: { fr: 'L’erreur de test passe de 971 à 1 049 MW. Le score est moins bon, mais la prévision est réalisable.', en: 'The test error goes from 971 to 1,049 MW. The score is worse, but the forecast can really be made.' },
        ancre: 'versions',
      },
    ],
  },

  racing: {
    limite: { fr: 'la physique est simplifiée et la piste fait 12 m de large partout. Battre le vrai temps à Monza ne veut donc pas dire mieux conduire.', en: 'the physics is simplified and the track is 12 m wide everywhere. Beating the real time at Monza therefore does not mean driving better.' },
    court: {
      probleme: { fr: 'la voiture récitait une liste de mouvements sans voir la piste : presque chaque modification l’envoyait dans un mur.', en: 'the car recited a list of moves without seeing the track: almost every change sent it into a wall.' },
      solution: { fr: 'la faire piloter par un réseau de neurones qui reçoit sa vitesse et les virages à venir.', en: 'have it driven by a neural network that receives its speed and the corners ahead.' },
    },
    etapes: [
      { nom: { fr: 'Poser une règle simple', en: 'Set a simple rule' }, texte: { fr: 'Un score, une sélection, une mutation : 100 voitures par génération.', en: 'One score, one selection, one mutation: 100 cars per generation.' } },
      { nom: { fr: 'Tester sur un circuit dessiné', en: 'Test on a drawn track' }, texte: { fr: 'Première version, où une voiture est une liste de mouvements.', en: 'First version, where a car is a list of moves.' } },
      { nom: { fr: 'Analyser les échecs', en: 'Analyse the failures' }, texte: { fr: 'Compter les voitures accidentées et chercher pourquoi le chrono stagne.', en: 'Count the crashed cars and find out why the lap time stalls.' } },
      { nom: { fr: 'Passer aux vrais circuits', en: 'Move to real circuits' }, texte: { fr: 'Piste et voiture réglées sur des tours de qualification de F1.', en: 'Track and car fitted to F1 qualifying laps.' } },
      { nom: { fr: 'Donner la vue à la voiture', en: 'Let the car see' }, texte: { fr: 'Un réseau de neurones remplace la liste de mouvements.', en: 'A neural network replaces the list of moves.' } },
    ],
    difficultes: [
      {
        titre: { fr: 'Des voitures qui récitent sans voir', en: 'Cars that recite without seeing' },
        probleme: { fr: 'Une fois le tour bouclé, le chrono stagnait. À la génération 138 d’un entraînement, les 50 parents finissaient le tour, mais seulement 2 enfants sur 50 : modifier un mouvement décalait toute la suite.', en: 'Once the lap was completed, the time stalled. At generation 138 of one run, all 50 parents finished the lap but only 2 children out of 50: changing one move shifted everything after it.' },
        solution: { fr: 'Garder le même algorithme, mais faire évoluer les 350 poids d’un réseau de neurones qui reçoit la vitesse et la forme de la piste.', en: 'Keep the same algorithm, but evolve the 350 weights of a neural network that receives the speed and the shape of the track.' },
        effet: { fr: 'À Monza, le réseau boucle le tour dans les 5 entraînements de 100 générations. La liste de mouvements n’y arrive dans aucun.', en: 'At Monza, the network completes the lap in all 5 runs of 100 generations. The list of moves does not in any of them.' },
        ancre: 'reseau',
      },
      {
        titre: { fr: 'Toutes les voitures dans le même mur', en: 'Every car into the same wall' },
        probleme: { fr: 'À l’épingle de Monaco, à 37 % du tour, toutes les voitures s’écrasaient. Freiner un peu ne rapportait rien, puisqu’elles touchaient quand même le mur.', en: 'At the Monaco hairpin, 37% into the lap, every car crashed. Braking a little earned nothing, since they still hit the wall.' },
        solution: { fr: 'Pénaliser la vitesse au moment du choc, entraîner les voitures par secteurs et ajouter un repère de freinage aux entrées du réseau.', en: 'Penalise the speed at impact, train the cars by sectors and add a braking marker to the network inputs.' },
        effet: { fr: 'Le réseau passe l’épingle et boucle Monaco en 1:20,64. Sur trois essais, un n’a tout de même pas fini le tour.', en: 'The network gets through the hairpin and laps Monaco in 1:20.64. Out of three runs, one still did not finish the lap.' },
        ancre: 'reseau',
      },
      {
        titre: { fr: 'Un score qui récompensait la lenteur', en: 'A score that rewarded slowness' },
        probleme: { fr: 'Mesurer la durée avant le choc favorisait les voitures lentes, qui mettent plus de temps à atteindre un mur.', en: 'Measuring the time before the crash favoured slow cars, which take longer to reach a wall.' },
        solution: { fr: 'Classer les voitures par distance atteinte, puis par temps. Le passage de la ligne est traité à part, car la position y repasse à zéro.', en: 'Rank the cars by distance reached, then by time. Crossing the line is handled separately, because the position goes back to zero there.' },
        effet: { fr: 'Une voiture qui avance bat toujours une voiture qui attend, et une arrivée bat toujours un accident.', en: 'A car that moves forward always beats one that waits, and a finish always beats a crash.' },
        ancre: 'version-1',
      },
    ],
  },

  roverrun: {
    limite: { fr: 'le rover choisit la meilleure position à 3 mouvements, sans tenir compte de son orientation à l’arrivée. Il peut donc perdre une phase à se retourner.', en: 'the rover picks the best position 3 moves ahead, without considering its orientation on arrival. It can therefore lose a phase turning around.' },
    court: {
      probleme: { fr: 'le programme semblait fonctionner, mais un essai sur dix plantait.', en: 'the program seemed to work, but one run in ten crashed.' },
      solution: { fr: 'répéter 800 essais, puis localiser l’erreur mémoire avec AddressSanitizer.', en: 'repeat 800 runs, then locate the memory error with AddressSanitizer.' },
    },
    etapes: [
      { nom: { fr: 'Lire le squelette fourni', en: 'Read the provided skeleton' }, texte: { fr: 'Carte, positions, mouvements et files venaient de l’enseignant.', en: 'Map, positions, moves and queues came from the teacher.' } },
      { nom: { fr: 'Concevoir l’arbre', en: 'Design the tree' }, texte: { fr: 'Un niveau par mouvement joué, un fils par mouvement restant.', en: 'One level per move played, one child per remaining move.' } },
      { nom: { fr: 'Choisir la feuille', en: 'Pick the leaf' }, texte: { fr: 'Celle dont la case d’arrivée coûte le moins cher.', en: 'The one whose landing cell is the cheapest.' } },
      { nom: { fr: 'Mesurer', en: 'Measure' }, texte: { fr: '100 essais depuis 8 points de départ, avec les mêmes graines.', en: '100 runs from 8 starting points, with the same seeds.' } },
      { nom: { fr: 'Corriger et revérifier', en: 'Fix and check again' }, texte: { fr: 'Mêmes essais avant et après la correction.', en: 'The same runs before and after the fix.' } },
    ],
    difficultes: [
      {
        titre: { fr: 'Un plantage intermittent', en: 'An intermittent crash' },
        probleme: { fr: 'Quand un mouvement était tiré deux fois, la fonction supprimait les deux exemplaires. Le niveau suivant de l’arbre lisait alors une case inexistante.', en: 'When a move was drawn twice, the function removed both copies. The next level of the tree then read a cell that did not exist.' },
        solution: { fr: 'AddressSanitizer a localisé l’écriture hors tableau. La fonction retire désormais un seul mouvement, désigné par son indice.', en: 'AddressSanitizer located the out-of-bounds write. The function now removes a single move, identified by its index.' },
        effet: { fr: 'Avec trois autres corrections, le rover atteint la base dans 800 essais sur 800, contre 707 auparavant.', en: 'Together with three other fixes, the rover reaches the base in 800 runs out of 800, against 707 before.' },
        ancre: 'correction',
      },
      {
        titre: { fr: 'Explorer tous les ordres possibles', en: 'Exploring every possible order' },
        probleme: { fr: 'Le rover joue 3 mouvements parmi 5, et leur ordre change la case d’arrivée.', en: 'The rover plays 3 moves out of 5, and their order changes the landing cell.' },
        solution: { fr: 'J’ai conçu un arbre n-aire où chaque chemin de la racine à une feuille est une suite ordonnée. Une branche est coupée dès qu’elle sort de la carte ou tombe dans une crevasse.', en: 'I designed an n-ary tree where each path from the root to a leaf is an ordered sequence. A branch is cut as soon as it leaves the map or falls into a crevasse.' },
        effet: { fr: 'L’arbre compte au plus 5 × 4 × 3 = 60 feuilles : il reste assez petit pour comparer toutes les possibilités.', en: 'The tree has at most 5 × 4 × 3 = 60 leaves: it stays small enough to compare every possibility.' },
        ancre: 'algorithme',
      },
      {
        titre: { fr: 'Un hasard qui se répétait', en: 'Randomness that repeated itself' },
        probleme: { fr: 'Un demi-tour sur un erg réinitialisait le générateur aléatoire avec l’heure courante. Les mêmes tirages pouvaient revenir.', en: 'A U-turn on an erg reset the random generator with the current time. The same draws could come back.' },
        solution: { fr: 'Le générateur n’est plus initialisé qu’une fois, au départ.', en: 'The generator is now initialised only once, at the start.' },
        effet: { fr: 'Un demi-tour sur un erg n’a plus d’influence sur les tirages suivants.', en: 'A U-turn on an erg no longer affects the following draws.' },
        ancre: 'correction',
      },
    ],
  },

  cdataframe: {
    limite: { fr: 'le dépôt contient toujours les deux bogues décrits ci-dessus, trouvés en relisant le code pour ce portfolio.', en: 'the repository still contains the two bugs described above, found while re-reading the code for this portfolio.' },
    court: {
      probleme: { fr: 'toutes les colonnes affichaient le même titre.', en: 'every column displayed the same title.' },
      solution: { fr: 'comprendre qu’elles partageaient un pointeur, et qu’il fallait copier le texte.', en: 'understand that they shared a pointer, and that the text had to be copied.' },
    },
    etapes: [
      { nom: { fr: 'Définir les structures', en: 'Define the structures' }, texte: { fr: 'Une colonne, puis un tableau de pointeurs vers des colonnes.', en: 'A column, then an array of pointers to columns.' } },
      { nom: { fr: 'Gérer la mémoire', en: 'Manage the memory' }, texte: { fr: 'Agrandir par blocs de 256 cases plutôt qu’une par une.', en: 'Grow in blocks of 256 cells rather than one at a time.' } },
      { nom: { fr: 'Écrire les opérations', en: 'Write the operations' }, texte: { fr: 'Insertion, affichage, recherche et comptages.', en: 'Insertion, display, search and counts.' } },
      { nom: { fr: 'Relire avec un outil', en: 'Review with a tool' }, texte: { fr: 'Plus tard, reprise du code avec AddressSanitizer.', en: 'Later, a new look at the code with AddressSanitizer.' } },
    ],
    difficultes: [
      {
        titre: { fr: 'Un pointeur n’est pas une copie', en: 'A pointer is not a copy' },
        probleme: { fr: 'Chaque colonne gardait l’adresse du même texte. Toutes affichaient donc le dernier titre écrit.', en: 'Each column kept the address of the same text. All of them therefore displayed the last title written.' },
        solution: { fr: 'Donner à chaque colonne sa propre copie du titre avec strdup, dans un tampon assez grand.', en: 'Give each column its own copy of the title with strdup, in a large enough buffer.' },
        effet: { fr: 'La cause est expliquée et le bogue reproduit sur cette page. Le dépôt contient toujours la version d’origine.', en: 'The cause is explained and the bug reproduced on this page. The repository still contains the original version.' },
        ancre: 'bogues',
      },
      {
        titre: { fr: 'Une mémoire qui ne grandit pas', en: 'Memory that does not grow' },
        probleme: { fr: 'La capacité annoncée augmentait de 256 à chaque fois, mais la mémoire réservée restait à 256 cases. La 257ᵉ valeur s’écrivait en dehors.', en: 'The declared capacity grew by 256 each time, but the reserved memory stayed at 256 cells. The 257th value was written outside it.' },
        solution: { fr: 'Réallouer selon la nouvelle capacité, et tester avec plus de 256 valeurs.', en: 'Reallocate according to the new capacity, and test with more than 256 values.' },
        effet: { fr: 'Le programme semblait correct avec 5 valeurs. J’en retiens qu’il faut tester les cas limites, pas seulement un petit exemple.', en: 'The program looked correct with 5 values. The lesson is to test edge cases, not just a small example.' },
        ancre: 'bogues',
      },
    ],
  },
};
