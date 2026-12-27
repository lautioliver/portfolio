---
title: "El pago válido que el sistema podía devolver"
summary: "En un sistema de cobros presenciales, dos avisos de un mismo pago podían terminar en una devolución equivocada. Lo encontró la revisión de un agente antes del merge. Yo decidí la regla nueva, y un test cubre el caso."
key: "valid-payment"
---

**En breve.** En un sistema de cobros presenciales, dos avisos de un mismo pago podían terminar en una devolución equivocada. Lo encontró la revisión de un agente antes del merge. Yo decidí la regla nueva, y un test cubre el caso.

**Contexto.** El sistema ya cobraba por un medio y sumaba otro: una terminal de tarjetas. Los agentes escribían y revisaban el código; yo definía el proceso, tomaba las decisiones y hacía el merge.

**Problema.** El proveedor de pagos podía avisar dos veces del mismo cobro, con identificadores distintos. El sistema tomaba el segundo aviso como un cobro duplicado y lo devolvía, aunque la compra ya se hubiera entregado.

**Por qué pasaba.** La regla era razonable cuando se escribió, porque la terminal todavía no se usaba en ese flujo. Al sumarla, la regla dejó de ser cierta y ningún test lo mostraba.

**Decisión.** Había dos salidas: aceptar el riesgo por escrito o tratar los dos avisos como un solo pago. Elegí la segunda. El agente no la tomó solo porque cambiaba una regla del negocio ya documentada.

**Resultado.** Primero se escribieron tests que fallaban, con los avisos en los dos órdenes posibles, y después el arreglo. Entró con la suite completa en verde, en menos de una hora desde la revisión.

**Lo que no sé.** El error se reprodujo con un proveedor simulado, no con una terminal real. No puedo decir que haya evitado una pérdida concreta.

**Qué aprendí.** Las reglas también vencen. Esta era correcta cuando se escribió y dejó de serlo cuando el sistema sumó una forma nueva de cobrar. Desde entonces, cuando agrego un caso, no pregunto solo si el código nuevo funciona: pregunto qué reglas viejas daban por hecho que ese caso no existía.
