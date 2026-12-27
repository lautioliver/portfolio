---
title: "La revisión que podía ejecutar código de un desconocido"
summary: "Una herramienta que revisa cambios corría sus tests sin mirar quién los había escrito. Lo encontramos investigando una alarma que apuntaba a otra cosa. Decidí que el código de un desconocido no corre sin el sí de una persona, y hay tests que sostienen esa regla."
key: "review-stranger-code"
---

## Contexto

Barrilete es un conjunto abierto de reglas y herramientas para trabajar con agentes de código. Una de ellas revisa los cambios propuestos: lee el código y corre sus tests para comprobar que lo que dice el autor es cierto.

## Problema

Los tests también son código. Si el cambio venía de la copia de un desconocido, revisarlo era ejecutar su código en la máquina de quien revisaba, con acceso a todo lo que esa sesión podía leer. La herramienta no preguntaba ni avisaba.

## Cómo se encontró

Un directorio público marcó la herramienta con una alerta crítica por otro motivo. Le pedí a un agente que la investigara. La alerta era, casi seguro, falsa. Al leer el código para descartarla apareció este riesgo, que la alerta no mencionaba.

## Decisión

Aislar los tests era lo más completo, pero también un proyecto aparte. Elegí una regla más simple: si el cambio viene de afuera, o no se puede saber de dónde viene, no se ejecuta nada sin el sí de una persona que ya sabe lo que arriesga. Sin ese sí, la revisión sigue leyendo el código y aclara qué quedó sin comprobar.

## Cómo se comprobó

El primer arreglo tenía sus tests en verde. Otro agente lo revisó debilitando la regla a propósito: cambió «no los corras» por «correlos», y los tests siguieron pasando. También señaló que un cambio podía ejecutar código antes de los tests, al abrir su copia de trabajo. Lo reprodujimos en un repositorio de prueba. El segundo arreglo cierra los dos huecos.

## Lo que no sé

No probamos un ataque completo ni tengo indicios de que alguien haya usado este hueco. La regla tampoco aísla nada: si una persona dice que sí, el código corre con los mismos permisos que antes.

## Qué aprendí

Revisar código parece leer, pero muchas veces es ejecutar. Desde entonces, antes de automatizar una revisión pregunto qué se va a ejecutar, quién lo escribió y qué puede tocar. Y una alarma falsa también merece que alguien mire: esta se equivocó de lugar, pero nos hizo leer el código.
