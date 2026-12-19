<?php

namespace Database\Seeders;

/**
 * UPSI references
 * https://www.upsi.edu.my/category/kolej/?lang=ms
 * https://www.upsi.edu.my/accommodations/
 * https://fsmt.upsi.edu.my/wp-content/uploads/2026/10/Buku-Panduan-Akademik-FSM-A261-r1-c.pdf#page=6
 * https://pustaka2.upsi.edu.my/edutourism/upsi-arena/
 * https://bendahari.upsi.edu.my/wp-content/uploads/2021/03/JKTK_SW_L11.pdf#page=1
 * https://bendahari.upsi.edu.my/wp-content/uploads/2020/12/JKTK_SW_L2.pdf#page=2
 */
final class SuperUpsiDemoProgram
{
    public const COLLEGES = [
        'KAB' => ['Kolej Aminuddin Baki', 'Aminuddin Baki', 'Maroon and white', 'Aina Qistina Razali', 'Hakim Rafiq Zaid'],
        'KAHS' => ['Kolej Awang Had Salleh', 'Awang Had Salleh', 'Royal blue and white', 'Sofea Imani Hamdan', 'Farhan Naufal Adli'],
        'KUO' => ['Kolej Ungku Omar', 'Ungku Omar', 'Emerald and black', 'Nurin Aleesya Zamri', 'Aqil Danish Azman'],
        'KHAR' => ['Kolej Harun Aminurrashid', 'Harun Aminurrashid', 'Gold and navy', 'Husna Batrisya Suhaimi', 'Irfan Rayyan Kamarul'],
        'KZ' => ['Kolej Za’ba', 'Za’ba', 'Crimson and black', 'Dania Izzati Zulkifli', 'Amir Luqman Mahadi'],
        'UKLK' => ['Unit Kediaman Luar Kolej', 'Off-campus delegation', 'Purple and white', 'Sara Nadhirah Salleh', 'Faris Haziq Fauzan'],
    ];

    public const VENUES = [
        'stadium' => 'UPSI Stadium / Mini Stadium Football Field (Kampus Sultan Azlan Shah)',
        'multipurpose' => 'Gelanggang Serbaguna – Futsal (UPSI Sports Centre)',
        'arena' => 'UPSI Arena – Indoor Arena (Kampus Sultan Azlan Shah)',
        'volleyball' => 'Gelanggang Bola Tampar (Kampus Sultan Abdul Jalil Shah)',
        'netball' => 'Gelanggang Bola Jaring (Kampus Sultan Abdul Jalil Shah)',
        'basketball' => 'Gelanggang Bola Keranjang (Kampus Sultan Azlan Shah)',
        'takraw' => 'Gelanggang Sepak Takraw (UPSI Sports Centre)',
        'outfield' => 'Padang Bola Sepak Luar (Kampus Sultan Abdul Jalil Shah)',
    ];

    /**
     * Code, sport, category, venue key, technician, minutes, group round days,
     * semi-final day, medal match day, score unit. Days are zero-indexed.
     */
    public const EVENTS = [
        ['FB', 'Football', "Men's", 'stadium', 'amina', 65, [0, 1, 2], 4, 6, 'goals'],
        ['FS', 'Futsal', "Women's", 'multipurpose', 'zaki', 40, [2, 2, 3], 4, 5, 'goals'],
        ['VB', 'Volleyball', "Men's", 'volleyball', 'farah', 55, [0, 0, 1], 1, 2, 'sets won; best of five'],
        ['NB', 'Netball', "Women's", 'netball', 'farah', 55, [2, 3, 3], 4, 5, 'goals'],
        ['BB', 'Basketball', "Men's", 'basketball', 'idris', 55, [3, 3, 4], 5, 6, 'points'],
        ['ST', 'Sepak Takraw', "Men's", 'takraw', 'zaki', 35, [0, 1, 1], 2, 2, 'sets won; best of three'],
        ['BD', 'Badminton', 'Mixed Doubles', 'arena', 'idris', 40, [], 0, 1, 'games won; best of three'],
        ['TT', 'Table Tennis', "Women's Singles", 'arena', 'idris', 30, [], 1, 2, 'games won; best of five'],
        ['AT', 'Athletics', 'Mixed Long Jump', 'stadium', 'amina', 40, [], 4, 5, 'best legal jump in centimetres; higher mark advances'],
        ['TW', 'Tug of War', 'Mixed Teams', 'outfield', 'farah', 30, [], 5, 6, 'pulls won; best of three'],
    ];

    /** Group scores are in round order; knockout scores are in semi-final, final and bronze order. */
    public const SCORES = [
        'FB' => [[[2, 1], [0, 2], [1, 1]], [[2, 1], [1, 3], [2, 0], [0, 1]]],
        'FS' => [[[4, 2], [1, 4], [2, 2]], [[3, 2], [2, 4], [2, 3], [4, 1]]],
        'VB' => [[[3, 1], [0, 3], [3, 2]], [[3, 2], [0, 3], [1, 3], [3, 0]]],
        'NB' => [[[36, 28], [28, 41], [34, 29]], [[42, 31], [29, 38], [41, 37], [33, 35]]],
        'BB' => [[[62, 54], [49, 68], [60, 56]], [[67, 59], [57, 65], [72, 66], [61, 64]]],
        'ST' => [[[2, 1], [0, 2], [2, 1]], [[2, 0], [1, 2], [2, 1], [0, 2]]],
        'BD' => [[], [[2, 0], [1, 2], [1, 2], [2, 1]]],
        'TT' => [[], [[2, 3], [3, 1], [3, 2], [0, 3]]],
        'AT' => [[], [[568, 542], [551, 579], [584, 592], [556, 549]]],
        'TW' => [[], [[2, 0], [0, 2], [2, 1], [1, 2]]],
    ];
}
