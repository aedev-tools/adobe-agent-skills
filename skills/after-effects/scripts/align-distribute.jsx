#include "lib/json2.jsx"
#include "lib/utils.jsx"
#include "lib/design.jsx"

runDesign("align-distribute", function(a, comp, layers, d) {
    designLayout(a, comp, layers, d, false);
});
