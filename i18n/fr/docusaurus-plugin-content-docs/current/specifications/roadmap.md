---
slug: /specifications/roadmap
title: Feuille de route
sidebar_label: Feuille de route
sidebar_position: 1
---

# Feuille de route

## Plan directeur

![Plan AssemBLYA](/img/plan/MainPlan.jpg)

![Plan d'itérations](/img/plan/ItterationsPlan.jpg)

## Types de systèmes de largage

Configurations de charges utiles cibles :

1. Présent de 1 kg
2. Présent de 2 kg
3. Présent de 2,5 kg
4. 2 petits présents (largage double simple)
5. Largage napalm / gel chaud
6. Largage de mines
7. Système de type Vampire (facteur de forme plus petit)
8. Packages d'infanterie (plusieurs tailles)

Des notes associées se trouvent également sous [Système de type Vampire](./systems/vampire-style/readme.md) et les analyses de concurrents.

## Blocs de construction de la plateforme

- Pièces imprimées en 3D — voir [Modèles 3D](./3d/readme.md)
- Système de largage sous le ventre du drone
- Capteurs, câbles et activateurs
- Un servo par présent lorsque c'est pratique

## Objectifs de coût et d'échelle

| Catégorie                     | Objectif / Exigence                                               |
| ----------------------------- | ----------------------------------------------------------------- |
| **Objectif principal**        | Adapter des idées éprouvées pour réduire le coût unitaire.        |
| **Échelle de production**     | Viser une capacité de production de **10×**, **30×** et **50×**.  |
| **Propriété du système**      | Développer et posséder un système de largage à double charge.     |
| **Styles de cage de largage** | Explorer les cages de type Butterfly et IQOS.                     |
| **Variations de charges**     | Prendre en charge des présents de poids et dimensions différents. |

## Électronique (notes de travail)

| Carte               | Coût approx. |
| ------------------- | ------------ |
| Clone Arduino Nano  | ~80 UAH      |
| Clone Arduino Micro | ~230 UAH     |

Notes d'approvisionnement des servos : [Commandes](../user-guide/orders/readme.md).

## Travaux à court terme

- Préparer les images et la documentation
- Peser et dimensionner les charges utiles
- Sourcer les servos
- Discussions de partenariat avec d'autres unités
- Itérations de modélisation 3D
- Démonter les systèmes concurrents pour référence
- Imprimer les pièces et effectuer des tests sur banc

## Travaux à court terme (détail)

| Flux de travail                 | Activités                                                                                                                                          |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Images et documentation**     | Préparer les images produits, la documentation technique et les matériaux de référence.                                                            |
| **Caractérisation des charges** | Peser les charges utiles et évaluer leurs dimensions, équilibre et scalabilité.                                                                    |
| **Composants d'actionnement**   | Sourcer des servos adaptés et évaluer leurs performances, disponibilité et exigences d'intégration.                                                |
| **Collaboration inter-unités**  | Mener des discussions avec d'autres unités pour identifier des opportunités de partenariat, des exigences partagées et des dépendances techniques. |
| **Modélisation 3D**             | Développer et itérer les modèles 3D en fonction des résultats de tests, des vérifications d'ajustement et des retours de conception.               |
| **Benchmark concurrentiel**     | Démonter les systèmes concurrents pour référence, avec une attention appropriée à la sécurité et aux considérations légales.                       |
| **Prototypage et tests**        | Imprimer des pièces prototypes et effectuer des tests sur banc pour évaluer l'ajustement, la fonction, la durabilité et la répétabilité.           |

## Liens de référence

Références concurrentielles / marché :

- [Nayavu — montage](https://nayavu.com.ua/ua/p2711893576-kreplenie-dlya-sbrosa.html)
- [Nayavu — Soul 1,5 kg](https://nayavu.com.ua/ua/p2711292205-sbros-15kg-soul.html)
- [Nayavu — Soul Eater](https://nayavu.com.ua/ua/p2711870195-sbros-soul-eater.html)
- [Steel Hornets DS2](https://steelhornets.com.ua/skyd-fpv-ds2/)

Notes photos complètes des concurrents : [Concurrents](../development/competitors/steel-hornets/readme.md).
