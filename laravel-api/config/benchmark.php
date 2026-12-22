<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Mode benchmark
    |--------------------------------------------------------------------------
    |
    | Quand il est activé, la création, la modification et la suppression de
    | produits sont accessibles sans authentification, afin de mesurer les
    | performances de l'API (par exemple avec JMeter) sans gérer de token.
    | Tous les autres endpoints gardent leur authentification habituelle.
    | Laisser à false en dehors des campagnes de mesure.
    |
    */

    'mode' => (bool) env('BENCHMARK_MODE', false),

];
