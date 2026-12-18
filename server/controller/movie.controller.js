const movieService = require('../service/movies.sevice')
const constants = require('../utils/constants')

// TMDB failures are reported as a bad gateway rather than leaking its message
const sendError = (res, error) => {
    if (error.status) return res.status(error.status).send({ message: error.message })
    console.error('catalogue request failed:', error.message)
    return res.status(502).send({ message: constants.MOVIE_LIST_FAILED })
}

const listMovies = async (req, res) => {
    try {
        const movies = await movieService.list(req.query.row || req.query.genre)
        return res.status(200).send(movies)
    } catch (error) {
        return sendError(res, error)
    }
}

const getDetails = async (req, res) => {
    try {
        const title = await movieService.details(req.params.mediaType, req.params.id)
        return res.status(200).send(title)
    } catch (error) {
        if (error.response?.status === 404) return res.status(404).send({ message: constants.TITLE_NOT_FOUND })
        return sendError(res, error)
    }
}

const search = async (req, res) => {
    try {
        const results = await movieService.search(req.query.query)
        return res.status(200).send(results)
    } catch (error) {
        return sendError(res, error)
    }
}

module.exports = {
    listMovies,
    getDetails,
    search
}
