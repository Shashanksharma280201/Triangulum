// Systems Triangulum supplies, grouped by family. Images and 3D models: Premio Inc. / C&T Solution
// (product images from premioinc.com, interactive models from their official Sketchfab account).
export const FAMILIES = [
  {
    id: 'cpu', name: 'CPU computing', blurb: 'Fanless and industrial PCs for control, vision and data acquisition.',
    items: [
      { id: 'rco-3000-rpl', name: 'RCO-3000-RPL', kind: 'Ultra-rugged fanless', spec: 'Intel® Core™ up to i9 (14th Gen), Q670E, EDGEBoost I/O, 9–48 VDC', sf: '1420d8cb40964ef3b2f87cf1c1cebe4b' },
      { id: 'bco-3000-rpl', name: 'BCO-3000-RPL', kind: 'Small form factor', spec: '14th/13th/12th Gen Intel®, 2× DP, 1× HDMI, 4× COM, 3× LAN', sf: '9deab180b04344aca5d6f859bfe06996' },
      { id: 'rco-1000-asl-20', name: 'RCO-1000-ASL', kind: 'Fanless mini PC', spec: 'Intel Atom® x7433RE / x7835RE, DP + HDMI, 2.5″ bay', sf: '50c034f580c3431eb82112e02e38938e' },
      { id: 'aco-6000-rpl', name: 'ACO-6000-RPL', kind: 'Railway & in-vehicle', spec: 'Intel® Core™ (Series 2)/14th Gen, W680E PCH', sf: 'f495cf694ce84a429ec5b915ae97af6a' },
      { id: 'dco-1000-asl', name: 'DCO-1000-ASL', kind: 'DIN-rail fanless', spec: 'Intel Atom® x7000RE, 2× DP, 2× COM, 4× LAN' },
    ],
  },
  {
    id: 'gpu', name: 'GPU & edge AI', blurb: 'Inference computers and workstations with discrete GPUs or NVIDIA Jetson.',
    items: [
      { id: 'rco-6000-rpl-2', name: 'RCO-6000-RPL', kind: 'AI edge industrial', spec: 'Intel® Core™ (Series 2)/14th Gen, R680E, 2× PCIe for GPU', sf: 'a61bb1d7db184350848429ac11f11499' },
      { id: 'kco-3000-rpl', name: 'KCO-3000-RPL', kind: 'Edge AI workstation', spec: 'Dual GPU, PCIe Gen 5, 14th Gen Intel®, Q670E' },
      { id: 'jco-6000-orn-a_2ebio', name: 'JCO-6000-ORN', kind: 'NVIDIA Jetson AGX Orin™', spec: 'High-performance AI edge, 2× EDGEBoost I/O', sf: 'e8b5788359d543ca8f7652a4584425ad' },
      { id: 'jco-3000-orn-b_4l', name: 'JCO-3000-ORN', kind: 'NVIDIA Jetson Orin™ NX', spec: 'Mid-range AI edge, Orin NX / Nano Super, 4× LAN', sf: '3f0567d0e2f245c6ab0f5382eda05a92' },
      { id: 'jco-1000-orn-b_2l', name: 'JCO-1000-ORN', kind: 'Entry Jetson', spec: 'Orin NX Super / Nano Super, 2× LAN', sf: '25f3890895ab453eb6d1d63b1d816d97' },
      { id: 'wco-6000-thr-a', name: 'WCO-6000-THR', kind: 'IP66 physical AI', spec: 'NVIDIA® Jetson AGX Thor™, Holoscan-ready' },
    ],
  },
  {
    id: 'display', name: 'Displays & panel PCs', blurb: 'Touch computers and monitors for operator stations and wash-down areas.',
    items: [
      { id: 'aio-w215-mtl', name: 'AIO-W215-MTL', kind: '15.6″ all-in-one', spec: 'IP65 front, Intel® Core™ Ultra, 3× LAN, 2× COM', sf: 'ff5f697d3ea04cc2aaca530a0170c920' },
      { id: 'vio-w321-pc600-mtl', name: 'VIO-W321-PC600', kind: '21.5″ modular panel PC', spec: 'IP65, Intel® Core™ Ultra, 4× COM, 2× LAN', sf: '954da7e272644b91bd13ae4b99a49005' },
      { id: 'sio-w321-mtl', name: 'SIO-W321-MTL', kind: '21.5″ stainless steel', spec: 'Intel® Core™ Ultra 5 125U, for food and pharma lines', sf: 'b3c33615bff547a2ae1d27e9917faae1' },
      { id: 'aio-w221-mx', name: 'AIO-W221-MX', kind: '21.5″ touch monitor', spec: 'Full HD capacitive industrial monitor', sf: '2f6a862872ea43e48b62bc01788e53be' },
    ],
  },
  {
    id: 'rack', name: 'Rack-mount servers', blurb: 'Edge AI servers for control rooms, depots and equipment racks.',
    items: [
      { id: 'llm-1u-rpl', name: 'LLM-1U-RPL', kind: '1U edge AI server', spec: '14th Gen Intel® Core®, Q670E' },
      { id: 'llm-3u-am5', name: 'LLM-3U', kind: '3U edge AI server', spec: 'AMD Ryzen™ 9000 / EPYC 4005 or Intel® Core®', sf: '4443073a9d7f46eda71e4524ecc24efe' },
    ],
  },
  {
    id: 'boards', name: 'Boards & modules', blurb: 'Industrial motherboards and power modules for your own enclosures.',
    items: [
      { id: 'ct-xar01', name: 'CT-XAR01', kind: 'Mini-ITX motherboard', spec: 'LGA 1851 Intel® Core™ Ultra Series 2, W880', sf: '88ab1e39398d4a09837e0e65078cde0e' },
      { id: 'ct-das01', name: 'CT-DAS01', kind: '3.5″ SBC', spec: 'Intel Atom® x7000RE, 2× 2.5GbE, 5G SIM', sf: '72ec7a4566194a049b9e39903b17eb86' },
      { id: 'eco-1000', name: 'ECO-1000', kind: 'EnergyPack', spec: 'Supercapacitor backup for safe shutdown', sf: '40770a51051f4e3bb0c223ec4cd5ba87' },
    ],
  },
];
