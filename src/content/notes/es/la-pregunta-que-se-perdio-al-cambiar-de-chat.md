---
title: "La pregunta que se perdió al cambiar de chat"
summary: "Cambiamos el chat de un agente por uno limpio. El trabajo pasó entero, menos una pregunta que nadie iba a contestar."
key: "lost-question"
date: 2026-12-26
topic: agents
---

El contexto de un agente se llena. Cuando eso pasa, lo más simple es empezar un chat limpio. El problema es lo que queda en el viejo.

**El caso.** En Barrilete, cada agente tiene un rol y se hablan en una sala compartida, dentro de Orca. El chat del que coordina había pasado los 300 mil tokens, así que lo cerramos y le abrimos otro.

Antes anotamos todo lo que estaba en curso. Orca también hizo su parte: traspasó las tareas, los agentes que seguían trabajando y los avisos programados. Parecía completo.

Faltaba una pregunta. El coordinador se la había hecho a otro agente, que terminó su turno sin contestar. El aviso de que no había respuesta llegó al chat cerrado. **El chat nuevo no sabía que estaba esperando algo.** La encontramos leyendo a mano la bandeja de mensajes.

**El error.** Habíamos guardado lo que el agente estaba haciendo, pero no lo que estaba esperando. Una tarea a medias se nota. Una espera perdida no: no da error, solo silencio.

**La práctica.** Antes de cerrar un chat:
1. Anotá el trabajo en curso fuera de la conversación, con el paso que sigue.
2. Listá las preguntas que hizo y que siguen sin respuesta.
3. En el chat nuevo, volvé a mirar esa lista y reenviá solo lo que siga pendiente.

Lo convertimos en un procedimiento, con un script que arma la lista. La primera versión tenía su propio error: si el otro agente decía «sigo en eso», contaba la pregunta como respondida. Lo encontró la revisión.

**Lo que me llevo.** La conversación sirve para pensar, no para guardar el estado del trabajo. Si cerrar un chat te da miedo, hay algo importante que está solo ahí.

**El límite.** El script sabe si alguien contestó, no si contestó lo que hacía falta. Eso todavía hay que leerlo.
