/**
 * compounds.js
 * Compuestos que se pueden formar en el Modo Alquimia.
 * Cada compuesto: display (fórmula con subíndices), name, composition
 * (conteo de átomos por símbolo, en el orden en que se escribe la fórmula)
 * y fact (para qué se usa / dato curioso).
 */
const compounds = [
  { display: "H₂O", name: "Agua", composition: { H: 2, O: 1 }, fact: "Esencial para la vida: forma océanos, ríos y es el principal componente de los seres vivos." },
  { display: "CO₂", name: "Dióxido de carbono", composition: { C: 1, O: 2 }, fact: "Lo exhalamos al respirar; las plantas lo usan para hacer fotosíntesis." },
  { display: "O₂", name: "Oxígeno molecular", composition: { O: 2 }, fact: "Es el gas que respiramos para obtener energía de los alimentos." },
  { display: "N₂", name: "Nitrógeno molecular", composition: { N: 2 }, fact: "Compone el 78% del aire que respiramos." },
  { display: "NaCl", name: "Sal de mesa", composition: { Na: 1, Cl: 1 }, fact: "La sal que usamos para cocinar; también regula fluidos en el cuerpo." },
  { display: "CH₄", name: "Metano", composition: { C: 1, H: 4 }, fact: "Componente principal del gas natural; se usa como combustible." },
  { display: "NH₃", name: "Amoniaco", composition: { N: 1, H: 3 }, fact: "Se usa en productos de limpieza y como base para fertilizantes." },
  { display: "CO", name: "Monóxido de carbono", composition: { C: 1, O: 1 }, fact: "Gas tóxico e incoloro producido por combustión incompleta." },
  { display: "HCl", name: "Ácido clorhídrico", composition: { H: 1, Cl: 1 }, fact: "Se produce naturalmente en el estómago para digerir alimentos." },
  { display: "H₂SO₄", name: "Ácido sulfúrico", composition: { H: 2, S: 1, O: 4 }, fact: "Uno de los ácidos más usados en la industria, por ejemplo en baterías de auto." },
  { display: "HNO₃", name: "Ácido nítrico", composition: { H: 1, N: 1, O: 3 }, fact: "Se usa para fabricar fertilizantes y explosivos." },
  { display: "NaOH", name: "Hidróxido de sodio", composition: { Na: 1, O: 1, H: 1 }, fact: "Conocida como sosa cáustica; se usa para fabricar jabón y destapar caños." },
  { display: "KOH", name: "Hidróxido de potasio", composition: { K: 1, O: 1, H: 1 }, fact: "Se usa para fabricar jabones líquidos y baterías alcalinas." },
  { display: "CaO", name: "Óxido de calcio", composition: { Ca: 1, O: 1 }, fact: "Conocida como cal viva; se usa en construcción para hacer cemento." },
  { display: "MgO", name: "Óxido de magnesio", composition: { Mg: 1, O: 1 }, fact: "Se usa como antiácido estomacal y en materiales resistentes al calor." },
  { display: "ZnO", name: "Óxido de zinc", composition: { Zn: 1, O: 1 }, fact: "Ingrediente común en protectores solares y cremas para la piel." },
  { display: "Al₂O₃", name: "Óxido de aluminio", composition: { Al: 2, O: 3 }, fact: "Forma la capa protectora que evita que el aluminio se siga oxidando; también se usa como abrasivo." },
  { display: "Fe₂O₃", name: "Óxido de hierro", composition: { Fe: 2, O: 3 }, fact: "Es el compuesto que forma el óxido rojizo (herrumbre) en el metal expuesto al aire y la humedad." },
  { display: "SO₂", name: "Dióxido de azufre", composition: { S: 1, O: 2 }, fact: "Se produce al quemar combustibles con azufre; contribuye a la lluvia ácida." },
  { display: "SO₃", name: "Trióxido de azufre", composition: { S: 1, O: 3 }, fact: "Se combina con agua para formar ácido sulfúrico." },
  { display: "CaCO₃", name: "Carbonato de calcio", composition: { Ca: 1, C: 1, O: 3 }, fact: "Forma el mármol, la caliza y las conchas marinas." },
  { display: "NaHCO₃", name: "Bicarbonato de sodio", composition: { Na: 1, H: 1, C: 1, O: 3 }, fact: "Se usa para hornear, como antiácido y para limpiar." },
  { display: "H₂O₂", name: "Peróxido de hidrógeno", composition: { H: 2, O: 2 }, fact: "Conocida como agua oxigenada; se usa para desinfectar heridas y como blanqueador." },
  { display: "CuSO₄", name: "Sulfato de cobre", composition: { Cu: 1, S: 1, O: 4 }, fact: "Forma cristales azules; se usa en agricultura como fungicida." },
  { display: "KMnO₄", name: "Permanganato de potasio", composition: { K: 1, Mn: 1, O: 4 }, fact: "Un desinfectante y oxidante fuerte de color púrpura intenso." },
  { display: "AgNO₃", name: "Nitrato de plata", composition: { Ag: 1, N: 1, O: 3 }, fact: "Se usa en fotografía tradicional y para detectar la presencia de cloruros." },
  { display: "C₆H₁₂O₆", name: "Glucosa", composition: { C: 6, H: 12, O: 6 }, fact: "El azúcar simple que las células usan como principal fuente de energía." },
  { display: "C₂H₆O", name: "Etanol", composition: { C: 2, H: 6, O: 1 }, fact: "El alcohol presente en bebidas alcohólicas; también se usa como combustible y desinfectante." },
  { display: "C₃H₈", name: "Propano", composition: { C: 3, H: 8 }, fact: "Gas combustible usado en tanques de gas doméstico y parrillas." },
  { display: "C₂H₄", name: "Etileno", composition: { C: 2, H: 4 }, fact: "Un gas que las plantas usan para madurar frutas; también es materia prima del plástico." }
];

if (typeof module !== "undefined" && module.exports) {
  module.exports = compounds;
} else {
  window.compounds = compounds;
}