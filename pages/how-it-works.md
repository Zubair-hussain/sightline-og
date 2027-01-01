---
title: "How Sightline OG Designs an Open Graph Image"
description: "A 1 MB text model reads a page title and picks the topic, feeling and colour. Code draws the picture, so the words are exact. The steps, scores and limits."
---
# How Sightline OG designs an Open Graph image

Image models paint a whole picture, and that is where misspelled words come from. Sightline OG splits the work in two: a small model makes the choices, and code draws the picture.

## 1. The model reads the title

It cuts the title into words, pairs of words and five-letter pieces. From those it picks:

- one of 20 topics, such as travel, food or security
- one of 8 feelings, such as calm, bold or premium
- a colour, when the text names one ("burnt orange background")

It has 1,054,848 parameters, one byte each, so the whole model is about 1 MB.

## 2. Code draws the picture

The topic chooses the illustration, the feeling chooses the background style, and the colour sets the palette. Ten backgrounds, 20 illustrations and 6 layouts give many designs for one title. The words are drawn last, as real text, so they are always exact.

If the model is less than 45% sure of the topic, the illustration is left out. A plain picture is better than a wrong one.

## 3. You change it in plain words

"Darker, bigger title, mountains" is read by simple rules, not by the model. That makes it fast and predictable, but it only knows a limited set of words.

## How was the model trained?

A much larger model, [Qwen3-Embedding-0.6B](https://huggingface.co/Qwen/Qwen3-Embedding-0.6B), labelled 392,000 real page titles from [FineWeb](https://huggingface.co/datasets/HuggingFaceFW/fineweb). The small model learned to give the same answers. It trained on a free Kaggle GPU. The [training code](https://github.com/Zubair-hussain/sightline-og/tree/main/training) is in the repo.

## Where does it go wrong?

- It finds the right topic for __RIGHT__ of 160 test titles, so about one in five is wrong. "How black holes evaporate" gets a food bowl.
- It reads English only.
- The test titles are clear examples written with an AI assistant. Real titles are harder.

[Read the full model card](model/) or [try it with your title](./).
