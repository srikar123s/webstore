import React, { useState } from "react";
import "./SignUp.css";
import { Link, useNavigate } from "react-router-dom";

const SignUp = () => {
    const [error, setError] = useState('');
    const [userDetails, setUserDetails] = useState({
        name: '',
        email: '',
        password: '',
        confirm_password: ''
    });
    const navigate = useNavigate();

    const handleOnchange = (e) => {
        setUserDetails({
            ...userDetails,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (userDetails.confirm_password === '' || userDetails.password === '' || userDetails.email === '' || userDetails.name === '') {
            setError('please fill in all the required field');
            return;
        }
        if (userDetails.password !== userDetails.confirm_password) {
            setError('Passwords do not match');
            return;
        }

        try {
            const response = await fetch('/api/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    name: userDetails.name,
                    email: userDetails.email,
                    password: userDetails.password
                })
            });

            const data = await response.json();

            if (response.ok) {
                setUserDetails({
                    name: '',
                    email: '',
                    password: '',
                    confirm_password: ''
                });
                setError('');
                navigate('/sign-in');
            } else {
                setError(data.message || 'Failed to register');
            }
        } catch (err) {
            setError('Failed to register. Please try again.');
        }
    };

    return (
        <main className="main-sign_up_container">
            <form onSubmit={handleSubmit} className="sign-up-container">
                <p className="error-paragraph">{error !== '' ? `Error: ${error}` : null}</p>
                <h3>Sign up</h3>
                <div className="inputs"></div>
                <div className="input-div">
                    <label htmlFor="name">
                        Name
                    </label>
                    <input name="name" id="name" type="text"
                        onChange={handleOnchange}
                        value={userDetails.name}
                    />
                </div>
                <div className="input-div">
                    <label htmlFor="email">
                        Email
                    </label>
                    <input name="email" id="email" type="email"
                        onChange={handleOnchange}
                        value={userDetails.email}
                    />
                </div>
                <div className="input-div">
                    <label htmlFor="password">
                        password
                    </label>
                    <input name="password" id="password" type="password"
                        onChange={handleOnchange}
                        value={userDetails.password}
                    />
                </div>
                <div className="input-div">
                    <label htmlFor="confirm_password">
                        Confirm Password
                    </label>
                    <input name="confirm_password" id="confirm_password" type="password"
                        onChange={handleOnchange}
                        value={userDetails.confirm_password}
                    />
                </div>
                <button className="sign-up-button">
                    Sign up
                </button>
                <p className="sign-up-redirect-p">Already have an account? <Link to="/sign-in">Sign in</Link></p>
            </form>
        </main>
    );
};

export default SignUp;