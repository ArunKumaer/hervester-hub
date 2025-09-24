import React, { Component } from 'react';
import { BrowserRouter as Router, Route, Switch, Redirect } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';

class SignUp extends Component {
  constructor(props) {
    super(props);
    this.state = {
      firstName: '',
      lastName: '',
      password: '',
      errors: {},
      submitted: false,
    };
  }

  validateForm = () => {
    const { firstName, lastName, password } = this.state;
    const errors = {};

    // First Name
    if (!firstName.trim()) {
      errors.firstName = 'First Name is required';
    } else if (!/^[A-Za-z]+$/.test(firstName)) {
      errors.firstName = 'Only characters allowed';
    }

    // Last Name
    if (!lastName.trim()) {
      errors.lastName = 'Last Name is required';
    } else if (!/^[A-Za-z]+$/.test(lastName)) {
      errors.lastName = 'Only characters allowed';
    }

    // Password
    if (!password) {
      errors.password = 'Password is required';
    } else {
      if (password.length < 8 || password.length > 12) {
        errors.password = 'Must be 8-12 characters long';
      }
      if (!/[A-Z]/.test(password)) {
        errors.password = 'Must include an uppercase letter';
      }
      if (!/[!@#$%^&*(),.?\":{}|<>]/.test(password)) {
        errors.password = 'Must include a special character';
      }
    }

    this.setState({ errors });
    return Object.keys(errors).length === 0;
  };

  handleChange = (e) => {
    this.setState({ [e.target.name]: e.target.value });
  };

  handleSubmit = (e) => {
    e.preventDefault();
    if (this.validateForm()) {
      this.setState({ submitted: true });
    }
  };

  render() {
    const { firstName, lastName, password, errors, submitted } = this.state;

    if (submitted) {
      return <Redirect to={{ pathname: '/welcome', state: { name: firstName } }} />;
    }

    return (
      <div className="container mt-5">
        <h2>Sign Up</h2>
        <form onSubmit={this.handleSubmit} className="border p-4 shadow rounded">
          <div className="form-group">
            <label>First Name</label>
            <input
              type="text"
              className="form-control"
              name="firstName"
              value={firstName}
              onChange={this.handleChange}
            />
            {errors.firstName && <small className="text-danger">{errors.firstName}</small>}
          </div>

          <div className="form-group">
            <label>Last Name</label>
            <input
              type="text"
              className="form-control"
              name="lastName"
              value={lastName}
              onChange={this.handleChange}
            />
            {errors.lastName && <small className="text-danger">{errors.lastName}</small>}
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              className="form-control"
              name="password"
              value={password}
              onChange={this.handleChange}
            />
            {errors.password && <small className="text-danger">{errors.password}</small>}
          </div>

          <button className="btn btn-primary">Sign Up</button>
        </form>
      </div>
    );
  }
}

class Welcome extends Component {
  render() {
    const name = this.props.location.state?.name || 'User';
    return (
      <div className="container mt-5">
        <div className="alert alert-success">
          <h4>Welcome, {name}!</h4>
          <p>You have successfully signed up.</p>
        </div>
      </div>
    );
  }
}

export default function App() {
  return (
    <Router>
      <Switch>
        <Route exact path="/" component={SignUp} />
        <Route path="/welcome" component={Welcome} />
      </Switch>
    </Router>
  );
}