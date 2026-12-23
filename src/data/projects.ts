/**
 * Projets — sources : CV et dépôts GitHub. Textes bilingues { fr, en }.
 * Ajouter un projet = ajouter un objet. `stack` ne contient que ce qui est
 * attesté ; ce qui manque est listé dans `todo` et s'affiche [à compléter].
 */
import type { L, RouteKey } from '../i18n';

export type FigureKey = 'degradation' | 'multiples' | 'schema' | 'matrix' | 'path' | 'sequence' | 'planner' | 'memory' | 'streets' | 'towers' | 'mri';

export interface Project {
  slug: string;
  n: string;
  title: L;
  dek: L;
  category: L;
  stack: L<string[]>;
  todo?: L<string[]>;
  figure: FigureKey;
  figCaption: L;
  caseStudy?: RouteKey; // route de l'étude de cas, si publiée
  repo?: string;
  team?: L;
}

const GH = 'https://github.com/MatteoLouet/';
const same = <T,>(v: T): L<T> => ({ fr: v, en: v });

export const projects: Project[] = [
  {
    slug: 'cmapss',
    n: '01',
    title: {
      fr: 'Ce moteur va-t-il tomber en panne dans les 30 prochains cycles ?',
      en: 'Will this engine fail within the next 30 cycles?',
    },
    dek: {
      fr: "Sept modèles comparés sur les données NASA C-MAPSS pour déclencher une alarme avant la panne d'un turboréacteur. Sur 100 moteurs jamais vus : 21 pannes imminentes détectées sur 25 (rappel 84 %), 3 fausses alarmes (précision 87,5 %).",
      en: 'Seven models compared on NASA C-MAPSS data to raise an alarm before a turbofan fails. On 100 unseen engines: 21 of 25 imminent failures detected (84% recall), 3 false alarms (87.5% precision).',
    },
    category: { fr: 'Machine learning · Maintenance prédictive', en: 'Machine learning · Predictive maintenance' },
    stack: same(['Python', 'pandas', 'scikit-learn', 'Plotly', 'React']),
    figure: 'degradation',
    figCaption: { fr: 'Capteur T50 de 36 moteurs, alignés sur la panne', en: 'T50 sensor of 36 engines, aligned on failure' },
    caseStudy: 'cmapss',
    repo: GH + 'NASA-C-MAPSS-FD001-engine-degradation-ML-Project-',
    team: { fr: 'avec Daniil Hirchyts', en: 'with Daniil Hirchyts' },
  },
  {
    slug: 'brain',
    n: '02',
    title: { fr: 'Délimiter une tumeur cérébrale sur une IRM', en: 'Outlining a brain tumour on an MRI scan' },
    dek: {
      fr: 'Un premier réseau repère les coupes qui contiennent de la lésion, un second en délimite les contours. Sur 40 patients absents de l’entraînement, le recouvrement avec l’annotation des experts (Dice) est de 0,87 pour la lésion entière et de 0,68 pour la partie rehaussée, la plus difficile.',
      en: 'A first network finds the slices that contain lesion, a second one outlines it. On 40 patients absent from training, overlap with the expert annotation (Dice) is 0.87 for the whole lesion and 0.68 for the enhancing part, the hardest one.',
    },
    category: { fr: 'Deep learning · Imagerie médicale', en: 'Deep learning · Medical imaging' },
    stack: same(['Python', 'PyTorch', 'scikit-learn', 'Streamlit']),
    figure: 'mri',
    figCaption: { fr: 'Coupe FLAIR d’un patient de test, puis régions prédites par le modèle', en: 'FLAIR slice of a test patient, then the regions predicted by the model' },
    caseStudy: 'brain',
    // repo : à ajouter quand le dépôt Brain_tumor_detection sera public
  },
  {
    slug: 'pathfinding',
    n: '03',
    title: { fr: 'Dijkstra, A*, Glouton, BFS sur les vraies rues de Paris', en: 'Dijkstra, A*, Greedy and BFS on the real streets of Paris' },
    dek: {
      fr: 'Une application qui compare quatre algorithmes de plus court chemin sur le réseau OpenStreetMap de Paris (77 147 intersections à pied) et anime leur exploration. Sur 60 trajets à pied, A* trouve le même chemin optimal que Dijkstra en explorant en médiane environ 8,5 fois moins de nœuds.',
      en: 'An app that compares four shortest-path algorithms on the OpenStreetMap network of Paris (77,147 walking intersections) and animates their search. Over 60 walking trips, A* finds the same optimal path as Dijkstra while exploring a median of about 8.5 times fewer nodes.',
    },
    category: { fr: 'Algorithmique des graphes · Optimisation', en: 'Graph algorithms · Optimisation' },
    stack: same(['Python', 'osmnx', 'Flask', 'deck.gl', 'OpenStreetMap']),
    figure: 'streets',
    figCaption: { fr: 'Tour Eiffel → Notre-Dame à pied : la zone explorée par A* (en rouge) ; celle de Dijkstra déborde du cadre', en: 'Eiffel Tower → Notre-Dame on foot: the area A* explores (red); Dijkstra’s spills beyond the frame' },
    caseStudy: 'pathfinding',
    repo: GH + 'paris-shortest-paths',
  },
  {
    slug: 'anfr',
    n: '04',
    title: { fr: 'Qui contrôle les antennes-relais françaises ?', en: 'Who controls France’s mobile masts?' },
    dek: {
      fr: 'Un tableau de bord décisionnel sur le registre ANFR des antennes, 9 exports annuels. De 2018 à 2026, la part des supports détenus par des sociétés d’infrastructures passe de 15 % à 50 %, celle des opérateurs de 38 % à 13 % ; un indice de dépendance classe les 96 départements.',
      en: 'A decision-support dashboard on the ANFR antenna register, 9 yearly exports. From 2018 to 2026, the share of sites owned by infrastructure companies rises from 15% to 50%, the operators’ share falls from 38% to 13%; a dependency index ranks the 96 départements.',
    },
    category: { fr: 'Business intelligence · Data storytelling', en: 'Business intelligence · Data storytelling' },
    stack: same(['Python', 'pandas', 'Streamlit', 'Plotly']),
    figure: 'towers',
    figCaption: { fr: 'Part des supports d’antennes, France métropolitaine, 2018 – 2026 (registre ANFR)', en: 'Share of antenna sites, metropolitan France, 2018 – 2026 (ANFR register)' },
    caseStudy: 'anfr',
    repo: GH + 'anfr-supports-dashboard',
  },
  {
    slug: 'consommation',
    n: '05',
    title: { fr: 'Prévoir la consommation électrique française du lendemain', en: 'Forecasting France’s electricity demand for the next day' },
    dek: {
      fr: "13 ans de données RTE éCO2mix, 12 régions, la météo et le calendrier pour prévoir la consommation nationale à J+1. Meilleur modèle : une forêt aléatoire, MAE de 1 238 MW (≈ 2,3 % de la consommation), contre 1 619 MW pour le modèle de base du notebook.",
      en: 'Thirteen years of RTE éCO2mix data, 12 regions, weather and calendar to forecast national demand one day ahead. Best model: a random forest, MAE of 1,238 MW (≈ 2.3% of demand), against 1,619 MW for the notebook’s baseline model.',
    },
    category: { fr: 'Machine learning · Énergie', en: 'Machine learning · Energy' },
    stack: same(['Python', 'pandas', 'scikit-learn', 'Open-Meteo API']),
    figure: 'multiples',
    figCaption: { fr: 'Profil de 24 h des 12 régions le jour du record, 28 février 2018, chaque région à sa propre échelle', en: '24-hour profile of the 12 regions on the record day, 28 February 2018, each region on its own scale' },
    caseStudy: 'elec',
    repo: GH + 'electricity-demand-forecasting',
  },
  {
    slug: 'roverrun',
    n: '06',
    title: { fr: 'RoverRun : optimiser le trajet d’un véhicule', en: 'RoverRun: optimising a vehicle’s route' },
    dek: {
      fr: "Projet S3 en C : un rover sur une carte de coûts construit l'arbre de ses mouvements possibles, puis suit la branche de coût minimal. Arbres n-aires, piles, files.",
      en: 'Semester-3 project in C: a rover on a cost map builds the tree of its possible moves, then follows the cheapest branch. N-ary trees, stacks, queues.',
    },
    category: { fr: 'Algorithmique · C', en: 'Algorithms · C' },
    stack: { fr: ['C', 'Arbre n-aire', 'Piles & files'], en: ['C', 'N-ary tree', 'Stacks & queues'] },
    repo: GH + 'RoverRun',
    team: { fr: 'avec Anthime L’Herminé et Mathis Petit', en: 'with Anthime L’Herminé and Mathis Petit' },
    figure: 'path',
    figCaption: { fr: 'Grille de coûts et chemin retenu', en: 'Cost grid and chosen path' },
    caseStudy: 'roverrun',
  },
  {
    slug: 'planner',
    n: '07',
    title: { fr: 'Study Planner : un planning d’études généré par un LLM', en: 'Study Planner: a study schedule generated by an LLM' },
    dek: {
      fr: 'Une application React et une API Express : l’objectif saisi devient un prompt, Llama 3.3 renvoie un plan de 4 semaines en JSON, et chaque semaine se range automatiquement dans l’emploi du temps.',
      en: 'A React app and an Express API: the goal you type becomes a prompt, Llama 3.3 returns a 4-week plan as JSON, and each week is slotted into the timetable automatically.',
    },
    category: { fr: 'Développement web · IA générative', en: 'Web development · Generative AI' },
    stack: same(['TypeScript', 'React', 'Express', 'Groq API']),
    figure: 'planner',
    figCaption: { fr: 'Une semaine de tâches rangée du lundi au vendredi', en: 'A week of tasks laid out Monday to Friday' },
    caseStudy: 'planner',
    repo: GH + 'study-planner',
  },
  {
    slug: 'cdataframe',
    n: '08',
    title: { fr: 'CDataframe : un dataframe écrit à la main en C', en: 'CDataframe: a dataframe written by hand in C' },
    dek: {
      fr: 'Ce que pandas cache : des colonnes, des pointeurs et des tableaux qui grandissent par réallocation. Un projet de S1 pour comprendre la mémoire, et deux bogues classiques : confondre un pointeur et une copie, oublier d’agrandir l’allocation avec la capacité.',
      en: 'What pandas hides: columns, pointers and arrays that grow by reallocation. A first-semester project to understand memory, and two classic bugs: confusing a pointer with a copy, forgetting to grow the allocation with the capacity.',
    },
    category: { fr: 'Structures de données · C', en: 'Data structures · C' },
    stack: { fr: ['C', 'malloc / realloc', 'Pointeurs'], en: ['C', 'malloc / realloc', 'Pointers'] },
    figure: 'memory',
    figCaption: { fr: 'Colonnes et tampons de valeurs en mémoire', en: 'Columns and value buffers in memory' },
    caseStudy: 'cdataframe',
    repo: GH + 'cdataframe',
    team: { fr: 'avec Anthime L’Herminé', en: 'with Anthime L’Herminé' },
  },
];

/** Autres dépôts — affichés en index compact sous les travaux choisis. */
export const archive: { title: string | L; what: L; stack: string; repo: string; team?: L }[] = [
  { title: 'Newsletter', what: { fr: 'Fil d’actualité en temps réel sur les actions et mots-clés suivis, limité à 61 médias gratuits et filtré contre le payant, le sponsorisé et le daté', en: 'Real-time news feed on followed stocks and keywords, limited to 61 free outlets and filtered against paywalled, sponsored and stale content' }, stack: 'Node.js · JavaScript · Electron', repo: GH + 'Newsletter' },
  { title: { fr: 'Calculateur de protéines', en: 'Protein calculator' }, what: { fr: 'Tableau dynamique par plage de poids et objectif sportif, validation en temps réel, export CSV', en: 'Dynamic table by weight range and training goal, live validation, CSV export' }, stack: 'React · Vite', repo: GH + 'protein-calculator' },
  { title: { fr: 'CV interactif', en: 'Interactive CV' }, what: { fr: 'Le CV en application Streamlit, données centralisées dans un module Python', en: 'The CV as a Streamlit app, data centralised in a Python module' }, stack: 'Python · Streamlit', repo: GH + 'cv-streamlit' },
  { title: 'ChargeCraft', what: { fr: 'Bornes de recharge : index AVL, chargeurs CSV/JSON, files d’événements (en cours)', en: 'EV charging stations: AVL index, CSV/JSON loaders, event queues (in progress)' }, stack: 'C', repo: GH + 'chargecraft' },
];
