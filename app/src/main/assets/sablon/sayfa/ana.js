"use strict";
// Kabuk komutları her yerde hazırdır. Hepsi için: Atölye > Kabuk > Yardım ve komutlar
let sayac = 0;

document.getElementById("dugme").onclick = async () => {
  sayac++;
  document.getElementById("baslik").textContent = sayac + " kez dokundun";
  await Kabuk.cihaz.titre(30);
};
