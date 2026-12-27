// The 3D tree: 40 narrated tours and 9 small models. tour = the ?t= name on the tour page, file = a .glb in models/, i = place in the picture sheet.
const DATA={
 "k": [
  {
   "t": "Hallmarks of aging",
   "k": [
    {
     "t": "Hallmark 1, genomic instability",
     "s": "hallmark-1",
     "tour": "hallmark-1",
     "i": 0,
     "what": "From a real, scanned gut lining into one cell and down to its DNA. See a break in the DNA and its repair, atom by atom."
    },
    {
     "t": "Hallmark 2, telomere attrition",
     "s": "hallmark-2",
     "tour": "hallmark-2",
     "i": 1,
     "what": "Chromosomes, the loop that guards their ends, why it wears down each time a cell divides, and how telomerase rebuilds it."
    },
    {
     "t": "Hallmark 3, epigenetic alterations",
     "s": "hallmark-3",
     "tour": "hallmark-3",
     "i": 2,
     "what": "How DNA is packed on spools, how methyl marks open and shut genes, and how the marks drift with age, like a clock."
    },
    {
     "t": "Hallmark 4, loss of proteostasis",
     "s": "hallmark-4",
     "tour": "hallmark-4",
     "i": 3,
     "what": "How a protein is made and folded, how helpers keep order, and how amyloid builds up in old brains."
    },
    {
     "t": "Hallmark 5, disabled macroautophagy",
     "s": "hallmark-5",
     "tour": "hallmark-5",
     "i": 4,
     "what": "How a cell wraps up and recycles its worn parts, how the lysosome works, and what builds up with age."
    },
    {
     "t": "Hallmark 6, deregulated nutrient sensing",
     "s": "hallmark-6",
     "tour": "hallmark-6",
     "i": 5,
     "what": "How a cell notices food, how the switch called mTOR chooses between growing and repairing, and why it tends to stick with age."
    },
    {
     "t": "Hallmark 7, mitochondrial dysfunction",
     "s": "hallmark-7",
     "tour": "hallmark-7",
     "i": 6,
     "what": "How mitochondria turn food and oxygen into ATP, how the ATP motor turns, and what changes with age."
    },
    {
     "t": "Hallmark 8, cellular senescence",
     "s": "hallmark-8",
     "tour": "hallmark-8",
     "i": 7,
     "what": "How a damaged cell stops dividing, how the immune system clears such cells away, and what happens when they stay."
    },
    {
     "t": "Hallmark 9, stem cell exhaustion",
     "s": "hallmark-9",
     "tour": "hallmark-9",
     "i": 8,
     "what": "How stem cells renew the gut and the blood, why they rest, and how they wear out with age."
    },
    {
     "t": "Hallmark 10, altered intercellular communication",
     "s": "hallmark-10",
     "tour": "hallmark-10",
     "i": 9,
     "what": "How cells talk through the blood, to the cell next door and in tiny parcels, and how those signals get noisy with age."
    },
    {
     "t": "Hallmark 11, chronic inflammation",
     "s": "hallmark-11",
     "tour": "hallmark-11",
     "i": 10,
     "what": "Follow a small scratch as white blood cells come to help, and see what happens when the alarm never goes quiet."
    },
    {
     "t": "Hallmark 12, dysbiosis",
     "s": "hallmark-12",
     "tour": "hallmark-12",
     "i": 11,
     "what": "Meet the bacteria that live in the slime of the gut, how they turn plant fiber into fuel, and how the gut lining zips shut."
    }
   ]
  },
  {
   "t": "Dogs",
   "k": [
    {
     "t": "Heart valve disease in dogs (MMVD)",
     "s": "heart-valve",
     "tour": "heart-valve",
     "i": 12,
     "what": "The most common heart disease of older small dogs. The heart opens, and the valve moves with each beat, thickens and leaks."
    },
    {
     "t": "Cloudy eyes in old dogs",
     "s": "cloudy-eyes",
     "tour": "cloudy-eyes",
     "i": 15,
     "what": "How a dog’s lens grows, why it turns hazy with age, how a cataract is different, and how a vet can tell them apart."
    },
    {
     "t": "Why some old dogs get lost at home",
     "s": "old-dogs-lost",
     "tour": "old-dogs-lost",
     "i": 14,
     "what": "From the whole brain of an aging dog to one nerve cell and one synapse, and what can change with age."
    },
    {
     "t": "Gum disease in dogs",
     "s": "gum-disease",
     "tour": "gum-disease",
     "i": 25,
     "what": "The hidden roots, the groove and the pocket, plaque and tartar, and the link with the rest of the body."
    },
    {
     "t": "Immune aging in dogs",
     "s": "immune-dogs",
     "tour": "immune-dogs",
     "i": 26,
     "what": "The thymus, the exam of young T cells, the lymph node, and what an old dog’s immune system still remembers."
    },
    {
     "t": "Why small dogs often live longer",
     "s": "small-dogs",
     "tour": "small-dogs",
     "i": 17,
     "what": "A giant and a very small dog, the growth signal IGF-1, how a young bone grows, and why growing fast may have a price."
    },
    {
     "t": "Can a pill slow aging in dogs",
     "s": "dog-pill",
     "tour": "dog-pill",
     "i": 18,
     "what": "Rapamycin, from the soil of Easter Island to the big dog study that is still running, and what is known so far."
    }
   ]
  },
  {
   "t": "Cats",
   "k": [
    {
     "t": "How a cat grows old",
     "s": "old-cat",
     "tour": "old-cat",
     "i": 13,
     "what": "What changes inside a cat with age: the kidneys, the heart wall, the muscle along the spine and the hip joint."
    },
    {
     "t": "Overactive thyroid in cats",
     "s": "thyroid",
     "tour": "thyroid",
     "i": 16,
     "what": "The tiny sacs that make thyroid hormone in a cat, the switch that gets stuck, and what too much hormone does."
    },
    {
     "t": "Cat heart muscle and HCM",
     "s": "cat-heart",
     "tour": "cat-heart",
     "i": 22,
     "what": "A cat’s heart: the wall, its muscle cells, a real scanned block of heart muscle, and what changes in thickened heart disease (HCM)."
    }
   ]
  },
  {
   "t": "Organs of dogs and cats",
   "k": [
    {
     "t": "Kidney",
     "s": "kidney",
     "tour": "kidney",
     "i": 20,
     "what": "A cat’s kidney: the whole organ, one nephron, a real filter scanned by an electron microscope, and what kidney disease changes."
    },
    {
     "t": "Gut wall and its microbes",
     "s": "gut-wall",
     "tour": "gut-wall",
     "i": 24,
     "what": "A dog’s colon cut open: the lining, two layers of mucus, the microbes, and what changes with age and gut disease."
    },
    {
     "t": "Arthritic joint",
     "s": "arthritic-joint",
     "tour": "arthritic-joint",
     "i": 21,
     "what": "A dog’s knee: cartilage up close, what osteoarthritis does, why it hurts, and how an antibody catches the pain signal."
    },
    {
     "t": "Muscle loss with age",
     "s": "muscle-loss",
     "tour": "muscle-loss",
     "i": 23,
     "what": "A slice through the back, a real scanned block of muscle, the nerve contact, and the stem cells that repair."
    }
   ]
  },
  {
   "t": "Cells and molecules",
   "k": [
    {
     "t": "Who tells a cell to grow (mTORC1)",
     "s": "mtorc1",
     "tour": "mtorc1",
     "i": 19,
     "what": "Inside one cell: the DNA, the power plants, the recycling yard, and a machine that needs two keys before the cell may grow."
    },
    {
     "t": "Mitochondria and ATP synthase",
     "s": "atp-synthase",
     "tour": "atp-synthase",
     "i": 27,
     "what": "Real mitochondria scanned by an electron microscope, with every fold traced, and the motor that makes ATP."
    },
    {
     "t": "Senescence and autophagy",
     "s": "senescence",
     "tour": "senescence",
     "i": 28,
     "what": "One repair cell of a dog’s heart valve: the recycling bag, the brake p16, and what happens when the recycling stalls."
    },
    {
     "t": "Telomere and shelterin",
     "s": "telomere",
     "tour": "telomere",
     "i": 29,
     "what": "From a dog’s white blood cell to the real chromosomes of a scanned dividing cell, and the six guards of their ends."
    },
    {
     "t": "Epigenetic clock",
     "s": "epigenetic-clock",
     "tour": "epigenetic-clock",
     "i": 33,
     "what": "The methyl marks on DNA, the clocks built from them, and what dog and cat clocks can and cannot tell."
    },
    {
     "t": "NAD+",
     "s": "nad",
     "tour": "nad",
     "i": 30,
     "what": "The small molecule every cell depends on: how it carries electrons, and how other proteins cut and spend it."
    },
    {
     "t": "NAD+ and SIRT1",
     "s": "nad-sirt1",
     "tour": "nad-sirt1",
     "i": 31,
     "what": "A protein that removes tags from other proteins and spends one NAD+ each time. See it open, close and get jammed."
    },
    {
     "t": "Rapamycin and mTOR",
     "s": "rapamycin",
     "tour": "rapamycin",
     "i": 32,
     "what": "The molecule that glues two proteins together, and what trials in mice, dogs and cats have and have not shown."
    }
   ]
  },
  {
   "t": "Other animals",
   "k": [
    {
     "t": "Elephant and p53",
     "s": "elephant",
     "tour": "elephant",
     "i": 34,
     "what": "Four p53 proteins gripping DNA, the extra copies elephants carry, and what is still debated."
    },
    {
     "t": "Naked mole-rat",
     "s": "naked-mole-rat",
     "tour": "naked-mole-rat",
     "i": 35,
     "what": "The machine that spins a very long sugar chain, and what the gene did in mice."
    },
    {
     "t": "Giant tortoise",
     "s": "tortoise",
     "tour": "tortoise",
     "i": 39,
     "what": "The shell in its layers, what it means to age slowly, and the DNA marks of the oldest land animal known."
    },
    {
     "t": "Parrot",
     "s": "parrot",
     "tour": "parrot",
     "i": 38,
     "what": "Nine air sacs, a lung that air crosses one way, and what is known about a long-lived bird."
    },
    {
     "t": "Horse hoof and insulin",
     "s": "horse-hoof",
     "tour": "horse-hoof",
     "i": 36,
     "what": "The bone, the wall of horn and the thin leaves between them, and what a very high level of insulin does to them."
    },
    {
     "t": "Rabbit gut and GI stasis",
     "s": "rabbit-gut",
     "tour": "rabbit-gut",
     "i": 37,
     "what": "The cecum, the colon that sorts fiber, the microbes, and why a gut that stops moving is so serious."
    }
   ]
  },
  {
   "t": "Small models to turn",
   "k": [
    {
     "t": "Dog heart, left side",
     "s": "canine-heart-mv",
     "file": "canine-heart-mv.glb",
     "i": 0,
     "what": ""
    },
    {
     "t": "Dog knee cartilage",
     "s": "canine-oa-cartilage-ngf",
     "file": "canine-oa-cartilage-ngf.glb",
     "i": 1,
     "what": ""
    },
    {
     "t": "Dog liver and pancreas",
     "s": "canine-hepato-pancreatic-mtor",
     "file": "canine-hepato-pancreatic-mtor.glb",
     "i": 2,
     "what": ""
    },
    {
     "t": "Cat heart muscle",
     "s": "feline-hcm-sarcomere",
     "file": "feline-hcm-sarcomere.glb",
     "i": 3,
     "what": ""
    },
    {
     "t": "Cat kidney filter",
     "s": "feline-nephron-podocyte",
     "file": "feline-nephron-podocyte.glb",
     "i": 4,
     "what": ""
    },
    {
     "t": "Cat back muscle with age",
     "s": "cat-back-muscle",
     "file": "c04-m04-feline-epaxial-mcs.glb",
     "i": 5,
     "what": "How the muscles along a cat’s spine thin with age, a full back beside a thin one."
    },
    {
     "t": "Kidney unit and its hormone signal",
     "s": "kidney-signal",
     "file": "c04-m02-5w21-fgf23-klotho-nephron.glb",
     "i": 6,
     "what": "A kidney filter unit beside the proteins that carry its signal, FGF23 and Klotho. Protein shapes from Protein Data Bank entry 5W21."
    },
    {
     "t": "Horse hoof membrane",
     "s": "equine-lamellar-bm",
     "file": "equine-lamellar-bm.glb",
     "i": 7,
     "what": ""
    },
    {
     "t": "Hallmarks, step by step",
     "s": "hallmarks-cascade",
     "file": "hallmarks-cascade.glb",
     "i": 8,
     "what": ""
    }
   ]
  }
 ]
};
