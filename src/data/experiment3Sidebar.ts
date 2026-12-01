import type { ExperimentInfoSidebarData } from '../components/ExperimentInfoSidebar';


export const experiment3SidebarData = {
  experimentLabel: 'Experiment 03',
  title: "Experiment Information",
  safety: [
    "Wear a lab coat, gloves and goggles; avoid contact with strong alkali and ethanol.",
    "Balance the centrifuge and close the lid before use.",
    "Do not look directly at ultraviolet light when viewing gels.",
    "Dispose of bacterial waste as biohazardous material.",
  ],
  principle:
    "Alkaline lysis separates plasmid DNA from chromosomal DNA through their different denaturation and renaturation behavior. During agarose gel electrophoresis, negatively charged DNA migrates toward the positive electrode. Migration depends on fragment size, allowing assessment of plasmid size and integrity.",
  questions: [
    {
      id: 1,
      question: "What enables plasmid separation by alkaline lysis?",
      options: ["Different denaturation and renaturation behavior", "Different DNA colors"],
      correctIndex: 0,
    },
    {
      id: 2,
      question: "In which direction does DNA migrate during electrophoresis?",
      options: ["From the negative to the positive electrode", "From the positive to the negative electrode"],
      correctIndex: 0,
    },
  ],
  instruments: [
    { id: 'centrifuge', name: "High-speed Centrifuge", englishName: 'High Speed Centrifuge', image: `./lab-assets/experiment3/highspeedcentrifuge.png` },
    { id: 'vortex', name: "Vortex Mixer", englishName: 'Vortex Oscillator', image: `./lab-assets/experiment3/vortexoscillator.png` },
    { id: 'water-bath', name: "Water Bath", englishName: 'Thermostatic Water Bath', image: `./lab-assets/experiment4/ppt/water-bath.png` },
    { id: 'flask', name: "Erlenmeyer Flask", englishName: 'Erlenmeyer Flask', image: `./lab-assets/experiment3/erlenmeyerflask.png` },
    { id: 'microwave', name: "Microwave", englishName: 'Microwave Oven', image: `./lab-assets/experiment3/microwaveovenclosed.png` },
    { id: 'power-supply', name: "Electrophoresis Power Supply", englishName: 'Electrophoresis Power Supply', image: `./lab-assets/experiment3/08251.png` },
    { id: 'gel-comb', name: "Gel Comb", englishName: 'Gel Comb', image: `./lab-assets/experiment3/08252.png` },
    { id: 'chamber', name: "Electrophoresis Tank", englishName: 'Electrophoresis Chamber', image: `./lab-assets/experiment6/08243.png` },
    { id: 'gel-imager', name: "UV Gel Imaging System", englishName: 'UV Gel Imaging System', image: `./lab-assets/experiment3/uvgelimagingsystem.png` },
    { id: 'silica-column', name: "Silica DNA Purification Column", englishName: 'DNA Purification Silica Column', image: `./lab-assets/experiment6/08242.png` },
  ],
  instrumentTrayOrder: [
    'gel-comb',
    'centrifuge',
    'silica-column',
    'microwave',
    'chamber',
    'vortex',
    'power-supply',
    'flask',
    'gel-imager',
    'water-bath',
  ],
  reagents: [
    { id: 'solution-i', name: "Resuspension buffer", englishName: 'Solution I', image: `./lab-assets/experiment3/08241.png` },
    { id: 'solution-ii', name: "Lysis buffer", englishName: 'Solution II', image: `./lab-assets/experiment3/08242.png` },
    { id: 'solution-iii', name: "Neutralization buffer", englishName: 'Solution III', image: `./lab-assets/experiment3/10.png` },
    { id: 'wash-solution', name: "Wash buffer", englishName: 'bleach wash solution', image: `./lab-assets/experiment3/08243.png` },
    { id: 'eluent', name: "Elution buffer", englishName: 'eluent', image: `./lab-assets/experiment3/08244.png` },
    { id: 'agarose', name: "Agarose powder", englishName: 'Agarose powder', image: `./lab-assets/experiment3/08245.png` },
    { id: 'tae', name: "1× TAE electrophoresis buffer", englishName: '1×TAE Electrophoresis Buffer', image: `./lab-assets/experiment3/reagentcarboyblue.png` },
    { id: 'gelred', name: "Nucleic acid gel stain", englishName: 'GelRed', image: `./lab-assets/experiment3/08246.png` },
    { id: 'dl2000', name: "DL2000 DNA ladder", englishName: 'DL2000 DNA Marker', image: `./lab-assets/experiment3/08247.png` },
    { id: 'loading-buffer', name: "6× DNA loading buffer", englishName: '6×DNA Loading Buffer', image: `./lab-assets/experiment3/08248.png` },
  ],
} satisfies ExperimentInfoSidebarData;
