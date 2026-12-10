# Design

Source of truth: `landing.html` (a static mock of the landing page).

It is converted into an editable OpenPencil document and rendered for review:

```sh
# HTML -> editable design file (.fig opens in the OpenPencil app)
openpencil import design/landing.html -o design/landing.fig

# design file -> preview image
openpencil export design/landing.fig -f png -o design/landing.png
```

`landing.fig` is the editable design; `landing.png` is the rendered preview.
Gradients and `background-clip: text` effects do not survive the HTML import -
refine them in the OpenPencil editor if needed.
