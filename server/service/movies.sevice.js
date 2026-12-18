const axios = require('axios')
require('dotenv').config()

const baseURL = process.env.MOVIE_DB_BASE_URL || 'https://api.themoviedb.org/3'
const apiKey = process.env.MOVIE_DB_API_KEY || ''

// TMDB issues a short v3 key and a long v4 read token; either works here.
const usesBearer = apiKey.startsWith('eyJ')

const tmdb = axios.create({
    baseURL,
    timeout: 10000,
    headers: usesBearer ? { Authorization: `Bearer ${apiKey}` } : {},
    params: usesBearer ? { language: 'en-US' } : { api_key: apiKey, language: 'en-US' }
})

/**
 * Every row the client may ask for. The client sends only the key, so it can
 * never make the server call an arbitrary TMDB path.
 */
const ROWS = {
    trending: { path: '/trending/all/week' },
    originals: { path: '/discover/tv', params: { with_networks: 213 }, mediaType: 'tv' },
    topRated: { path: '/movie/top_rated', mediaType: 'movie' },
    action: { path: '/discover/movie', params: { with_genres: 28 }, mediaType: 'movie' },
    comedy: { path: '/discover/movie', params: { with_genres: 35 }, mediaType: 'movie' },
    horror: { path: '/discover/movie', params: { with_genres: 27 }, mediaType: 'movie' },
    romance: { path: '/discover/movie', params: { with_genres: 10749 }, mediaType: 'movie' },
    documentary: { path: '/discover/movie', params: { with_genres: 99 }, mediaType: 'movie' },
    sciFi: { path: '/discover/movie', params: { with_genres: 878 }, mediaType: 'movie' },
    trendingMovies: { path: '/trending/movie/week', mediaType: 'movie' },
    popularMovies: { path: '/movie/popular', mediaType: 'movie' },
    trendingTv: { path: '/trending/tv/week', mediaType: 'tv' },
    popularTv: { path: '/tv/popular', mediaType: 'tv' },
    topRatedTv: { path: '/tv/top_rated', mediaType: 'tv' },
    crimeTv: { path: '/discover/tv', params: { with_genres: 80 }, mediaType: 'tv' },
    animationTv: { path: '/discover/tv', params: { with_genres: 16 }, mediaType: 'tv' },
    docuseries: { path: '/discover/tv', params: { with_genres: 99 }, mediaType: 'tv' }
}

const CACHE_TTL_MS = 10 * 60 * 1000
const MAX_CACHE_ENTRIES = 500
const cache = new Map()

/**
 * Catalogue data changes slowly and every subscriber sees the same rows, so
 * responses are cached in memory to stay well inside TMDB's rate limit.
 */
const cached = async (key, load) => {
    const hit = cache.get(key)
    if (hit && hit.expiresAt > Date.now()) return hit.value
    const value = await load()
    if (cache.size >= MAX_CACHE_ENTRIES) cache.delete(cache.keys().next().value)
    cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS })
    return value
}

const assertConfigured = () => {
    if (!apiKey) {
        const error = new Error('MOVIE_DB_API_KEY is not configured on the server')
        error.status = 503
        throw error
    }
}

const yearOf = (date) => (date ? Number(String(date).slice(0, 4)) || null : null)

const normalizeTitle = (item, mediaType) => {
    const type = item.media_type || mediaType || (item.first_air_date ? 'tv' : 'movie')
    return {
        id: item.id,
        mediaType: type,
        title: item.title || item.name || item.original_title || item.original_name || '',
        overview: item.overview || '',
        posterPath: item.poster_path || null,
        backdropPath: item.backdrop_path || null,
        releaseYear: yearOf(item.release_date || item.first_air_date),
        voteAverage: typeof item.vote_average === 'number' ? Math.round(item.vote_average * 10) / 10 : null,
        genreIds: item.genre_ids || []
    }
}

const isUsable = (item) => (item.mediaType === 'movie' || item.mediaType === 'tv') && (item.backdropPath || item.posterPath)

const list = async (rowKey) => {
    const row = ROWS[rowKey]
    if (!row) {
        const error = new Error(`Unknown row "${rowKey}"`)
        error.status = 400
        throw error
    }
    assertConfigured()
    return cached(`row:${rowKey}`, async () => {
        const { data } = await tmdb.get(row.path, { params: row.params })
        const results = (data.results || []).map((item) => normalizeTitle(item, row.mediaType)).filter(isUsable)
        return { row: rowKey, results }
    })
}

const pickTrailer = (videos = []) => {
    const youtube = videos.filter((video) => video.site === 'YouTube')
    const rank = (video) => {
        if (video.type === 'Trailer' && video.official) return 0
        if (video.type === 'Trailer') return 1
        if (video.type === 'Teaser') return 2
        return 3
    }
    const best = [...youtube].sort((a, b) => rank(a) - rank(b))[0]
    return best ? best.key : null
}

const maturityRating = (data, mediaType) => {
    if (mediaType === 'tv') {
        const ratings = data.content_ratings?.results || []
        return (ratings.find((item) => item.iso_3166_1 === 'US') || ratings[0])?.rating || null
    }
    const releases = data.release_dates?.results || []
    const us = releases.find((item) => item.iso_3166_1 === 'US')
    return us?.release_dates?.find((item) => item.certification)?.certification || null
}

const details = async (mediaType, id) => {
    if (!['movie', 'tv'].includes(mediaType) || !/^\d+$/.test(String(id))) {
        const error = new Error('Unknown title')
        error.status = 400
        throw error
    }
    assertConfigured()
    return cached(`details:${mediaType}:${id}`, async () => {
        const append = ['videos', 'credits', 'recommendations', mediaType === 'tv' ? 'content_ratings' : 'release_dates']
        const { data } = await tmdb.get(`/${mediaType}/${id}`, { params: { append_to_response: append.join(',') } })
        return {
            ...normalizeTitle(data, mediaType),
            tagline: data.tagline || null,
            runtime: data.runtime || data.episode_run_time?.[0] || null,
            seasons: data.number_of_seasons || null,
            genres: (data.genres || []).map((genre) => genre.name),
            maturityRating: maturityRating(data, mediaType),
            cast: (data.credits?.cast || []).slice(0, 6).map((person) => person.name),
            creators: mediaType === 'tv'
                ? (data.created_by || []).map((person) => person.name)
                : (data.credits?.crew || []).filter((person) => person.job === 'Director').map((person) => person.name),
            trailerKey: pickTrailer(data.videos?.results),
            recommendations: (data.recommendations?.results || [])
                .map((item) => normalizeTitle(item, mediaType))
                .filter(isUsable)
                .slice(0, 12)
        }
    })
}

const search = async (query) => {
    const term = String(query || '').trim()
    if (!term) return { query: term, results: [] }
    assertConfigured()
    return cached(`search:${term.toLowerCase()}`, async () => {
        const { data } = await tmdb.get('/search/multi', { params: { query: term, include_adult: false } })
        const results = (data.results || []).map((item) => normalizeTitle(item)).filter(isUsable)
        return { query: term, results }
    })
}

module.exports = {
    ROWS,
    list,
    details,
    search,
    normalizeTitle
}
