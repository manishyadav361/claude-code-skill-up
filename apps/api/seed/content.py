"""Words and places the sample data is built from. Everyone and everything here is made up."""

from dataclasses import dataclass
from typing import Literal

Setting = Literal["water", "coast", "hills"]


@dataclass(frozen=True)
class PlaceSeed:
    slug: str
    name: str
    region: str
    setting: Setting
    lat: float
    lng: float
    homes: int
    # How far homes may sit from the centre, as (south, north, west, east) degrees.
    # Lopsided where one side is a lake or the sea.
    spread: tuple[float, float, float, float]


PLACES = [
    PlaceSeed("kumarakom", "Kumarakom", "Kerala", "water", 9.607, 76.434, 34,
              (0.03, 0.04, 0.0, 0.05)),
    PlaceSeed("alappuzha", "Alappuzha", "Kerala", "water", 9.498, 76.345, 40,
              (0.04, 0.03, 0.01, 0.05)),
    PlaceSeed("muhamma", "Muhamma", "Kerala", "water", 9.602, 76.352, 16,
              (0.02, 0.03, 0.03, 0.0)),
    PlaceSeed("kainakary", "Kainakary", "Kerala", "water", 9.475, 76.385, 14,
              (0.02, 0.02, 0.01, 0.02)),
    PlaceSeed("mararikulam", "Mararikulam", "Kerala", "coast", 9.600, 76.302, 22,
              (0.03, 0.03, 0.0, 0.02)),
    PlaceSeed("palolem", "Palolem", "Goa", "coast", 15.011, 74.027, 24, (0.02, 0.02, 0.0, 0.03)),
    PlaceSeed("gokarna", "Gokarna", "Karnataka", "coast", 14.545, 74.322, 18,
              (0.02, 0.02, 0.0, 0.03)),
    PlaceSeed("manali", "Manali", "Himachal Pradesh", "hills", 32.243, 77.189, 44,
              (0.04, 0.04, 0.02, 0.02)),
    PlaceSeed("barot", "Barot", "Himachal Pradesh", "hills", 32.037, 76.849, 16,
              (0.02, 0.02, 0.02, 0.02)),
    PlaceSeed("tirthan-valley", "Tirthan Valley", "Himachal Pradesh", "hills", 31.640, 77.420, 24,
              (0.03, 0.03, 0.03, 0.03)),
    PlaceSeed("kinnaur", "Kinnaur", "Himachal Pradesh", "hills", 31.537, 78.257, 14,
              (0.02, 0.02, 0.02, 0.02)),
    PlaceSeed("landour", "Landour", "Uttarakhand", "hills", 30.459, 78.099, 18,
              (0.01, 0.02, 0.02, 0.02)),
    PlaceSeed("mukteshwar", "Mukteshwar", "Uttarakhand", "hills", 29.472, 79.648, 16,
              (0.02, 0.02, 0.02, 0.02)),
]  # fmt: skip

FIRST_NAMES = (
    "Aarav Aditi Amara Anil Anjali Arjun Bela Chetan Deepa Dhruv Elena Esha Farah Gauri Harish "
    "Ila Imran Ishaan Jaya Kabir Kavya Kiran Lakshmi Leela Madhu Mateo Meera Mohan Nadia Nikhil "
    "Nila Omar Pallavi Prem Priya Rahul Reena Rohan Ruth Sahil Sana Sofia Tara Tenzin Uma Varun "
    "Vikram Yasmin Yusuf Zoya"
).split()
LAST_NAMES = (
    "Ahmed Bhat Chandran Costa Das Desai Dorje Fernandes Ghosh Gupta Hegde Iyer Jacob Joshi Kapoor "
    "Khan Kurian Lobo Mathew Menon Mishra Nair Negi Pillai Rana Rao Rawat Reddy Sen Shah Sharma "
    "Sheikh Singh Thakur Varma"
).split()

HOST_NOTES = [
    "I grew up nearby and still live down the road.",
    "We run the home as a family. Someone is always around to help.",
    "I teach at the local school and host in between.",
    "Ask me about walks and where to eat. I have opinions.",
    "My parents built this place. I look after it now.",
    "",
]

PHOTO_ALTS = {
    "lake-house": "Wooden house with a red tiled roof and a deck over the water",
    "houseboat": "Houseboat with a woven cane roof on a palm-lined canal",
    "canal-house": "Yellow house behind a stone wall, with a canoe tied up on the canal",
    "lagoon-villa": "White villa among palm trees, reflected in still water",
    "palm-cottages": "Cottages under tall coconut palms",
    "hill-house": "Painted timber house below a forested mountain",
    "valley-cabin": "Cabin beside tall pines, looking over a green valley",
    "bedroom-balcony": "Wood-lined bedroom with a door to a small balcony",
    "bedroom-lake": "Bedroom with a wooden ceiling and a view through the window",
    "living-room": "Living room with a leather sofa and tall windows",
    "living-room-above": "Living and dining area seen from the floor above",
    "kitchen": "Kitchen with wooden cabinets and a gas range",
    "attic-bedroom": "Attic bedroom with a quilt and a window in the gable",
}

COVERS: dict[Setting, list[str]] = {
    "water": ["lake-house", "canal-house", "lagoon-villa"],
    "coast": ["palm-cottages", "lagoon-villa"],
    "hills": ["hill-house", "valley-cabin"],
}
ROOM_COVERS = ["bedroom-balcony", "bedroom-lake", "attic-bedroom"]
INTERIORS = [
    "bedroom-lake",
    "living-room",
    "kitchen",
    "living-room-above",
    "bedroom-balcony",
    "attic-bedroom",
]

TITLE_ENDINGS: dict[Setting, list[str]] = {
    "water": [
        "by the paddy fields", "with a canoe to borrow", "behind the jetty", "on a quiet canal",
        "with a shaded courtyard", "beside the bird sanctuary", "with a kitchen garden",
        "under the coconut palms", "facing the sunset", "near the ferry stop",
        "with a long veranda", "on the lake road", "with a mango tree", "above the boathouse",
    ],
    "coast": [
        "a short walk from the sea", "under the palms", "with an outdoor shower",
        "behind the dunes", "with a hammock porch", "near the fishing beach",
        "with a walled garden", "off the beach lane", "with a sea breeze",
        "beside the cashew trees",
    ],
    "hills": [
        "above the river", "with a wood stove", "in an apple orchard", "facing the snow line",
        "at the end of the road", "with a glass porch", "below the cedar forest",
        "with a stone terrace", "near the old temple path", "over the valley",
        "with a reading loft", "beside the trout stream", "in the upper village",
        "with a walnut tree",
    ],
}  # fmt: skip

KIND_WORDS = {
    "house": "House",
    "cottage": "Cottage",
    "villa": "Villa",
    "houseboat": "Houseboat",
    "apartment": "Apartment",
    "room": "Room",
}

OPENINGS: dict[Setting, list[str]] = {
    "water": [
        "Mornings start with boats going past and egrets in the shallows.",
        "The water is a few steps from the door.",
        "This is a working village, so expect ducks, bicycles and the odd temple drum.",
    ],
    "coast": [
        "You can hear the sea at night once the lane goes quiet.",
        "It's an easy walk to the beach, mostly through palms.",
        "The house stays cool even in the afternoon.",
    ],
    "hills": [
        "The air is cold and clear, and the valley opens up in front of you.",
        "The last stretch is on foot, about five minutes with a bag.",
        "On most evenings the peaks turn pink just before dark.",
    ],
}
MIDDLES = [
    "Rooms are simple and clean, with good mattresses and plenty of blankets.",
    "We redid the bathrooms last year, so there is hot water all day.",
    "There's a big table where people tend to end up talking.",
    "It suits families, or two couples who like having some space.",
    "The furniture is old and solid, and most of it belonged to my grandparents.",
]
CLOSINGS = [
    "Tell me when you arrive and I'll meet you at the gate.",
    "The nearest shop is ten minutes away and shuts at eight.",
    "Phone signal is patchy, so send me a message before you set out.",
    "I'm happy to arrange a taxi or a guide.",
    "Please take your shoes off at the door.",
]

REVIEW_OPENINGS = {
    5: [
        "Exactly as shown, and even quieter than we hoped.",
        "We stayed two nights longer than planned.",
        "The best sleep I've had in months.",
        "Spotless when we arrived, and easy to settle into.",
        "Our kids are already asking to go back.",
        "A lovely home, looked after with real care.",
    ],
    4: [
        "A comfortable stay in a great spot.",
        "Good value, and the host was quick to reply.",
        "We enjoyed it, with a couple of small niggles.",
        "Very pleasant, and close to what the photos show.",
    ],
    3: [
        "Fine for a night or two.",
        "Nice setting, but the rooms need some attention.",
        "It was okay for the price.",
    ],
    2: ["The place was not ready when we arrived.", "Smaller and older than the photos suggest."],
}
REVIEW_DETAILS = {
    5: [
        "Dinner on the first night was superb.",
        "The view from the porch is worth the trip.",
        "Hot water, fast wifi and proper pillows.",
        "The host drew us a map of walks and it was spot on.",
        "Everything we needed was in the kitchen.",
    ],
    4: [
        "Wifi dropped a few times in the evening.",
        "The road in is narrow, so arrive before dark.",
        "Bring repellent for after sunset.",
        "The second bedroom is on the small side.",
    ],
    3: [
        "There was building work next door in the mornings.",
        "The shower took a long time to warm up.",
        "Parking was further away than we expected.",
    ],
    2: ["Cleaning had been missed in the bathroom.", "We couldn't reach anyone for two hours."],
}

ROADS = ["Temple Road", "Old Post Office Road", "School Lane", "Market Road", "Orchard Lane"]
ENTRY_NOTES = [
    "The key is with the caretaker, who meets you at the gate",
    "Key box by the front door, code 2580",
    "Ring when you reach the lane and someone will walk down",
]
WIFI_WORDS = ["mango", "lantern", "monsoon", "kingfisher", "cardamom"]
ARRIVAL_MESSAGES = [
    "",
    "",
    "We should reach you by late afternoon.",
    "Our train gets in at 9 pm. Is a late check-in all right?",
    "Travelling with my parents, so a room downstairs would help.",
]
