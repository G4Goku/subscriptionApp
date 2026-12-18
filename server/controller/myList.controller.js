const User = require('../model/user.modal')

const MAX_ITEMS = 200

const sorted = (items = []) => [...items].sort((a, b) => new Date(b.addedAt) - new Date(a.addedAt))

const getMyList = async (req, res) => {
    return res.status(200).send({ items: sorted(req.user.myList) })
}

const addToMyList = async (req, res) => {
    try {
        const item = req.body
        // the filter makes adding the same title twice a no-op
        const updated = await User.findOneAndUpdate(
            {
                _id: req.user._id,
                [`myList.${MAX_ITEMS - 1}`]: { $exists: false },
                myList: { $not: { $elemMatch: { tmdbId: item.tmdbId, mediaType: item.mediaType } } }
            },
            { $push: { myList: { ...item, addedAt: new Date() } } },
            { new: true }
        )
        const user = updated || await User.findById(req.user._id)
        return res.status(200).send({ items: sorted(user.myList) })
    } catch (error) {
        return res.status(500).send({ message: error.message })
    }
}

const removeFromMyList = async (req, res) => {
    try {
        const tmdbId = Number(req.params.id)
        const updated = await User.findByIdAndUpdate(
            req.user._id,
            { $pull: { myList: { tmdbId, mediaType: req.params.mediaType } } },
            { new: true }
        )
        return res.status(200).send({ items: sorted(updated.myList) })
    } catch (error) {
        return res.status(500).send({ message: error.message })
    }
}

module.exports = {
    getMyList,
    addToMyList,
    removeFromMyList
}
