<?php

namespace App\Enums;

enum StatusMetadata: string
{
    case DRAFT = 'Draft';
    case SEDANG_DIPERIKSA = 'Sedang diperiksa';
    case PERLU_PERBAIKAN = 'Perlu perbaikan';
    case DITOLAK = 'Ditolak';
    case DITERIMA = 'Diterima';
}
